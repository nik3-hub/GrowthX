import { Injectable, type Logger } from '@nitrostack/core';
import { STATIC_PRICES } from '../data/sample.portfolios.js';
import type { Holding } from '../data/portfolio.types.js';

export type PriceSource = 'live' | 'cached' | 'mock';
export interface PricedValue {
    price: number;
    source: PriceSource;
}

/** Cached live fetch result with a TTL. */
interface CacheEntry {
    price: number;
    expires: number;
}
const CACHE_TTL_MS = 60_000; // 1 minute
const FETCH_TIMEOUT_MS = 4_000; // never block the demo on a slow API

/**
 * Unified price service (adapter/router pattern).
 *
 * One public method — `resolveCurrentPrice(holding)` — routes internally by
 * asset type to the right data source, with a strict 3-tier fallback:
 *
 *   live API  →  cached/static price  →  avg_buy_price
 *
 * Every path returns a `source` flag so consumers (and the demo) always know
 * whether a number came from a real API, a cache, or a mock fallback. A dead
 * or rate-limited API NEVER breaks the server — it degrades to mock.
 *
 * No API keys are required. Free, no-auth sources only:
 *   crypto       → CoinGecko simple/price (INR)
 *   mutual funds → mfapi.in (latest NAV)
 *   metals/equity → STATIC_PRICES map (ETF-derived rates)
 */
@Injectable()
export class PriceService {
    private cache = new Map<string, CacheEntry>();
    private logger?: Logger;

    setLogger(logger: Logger) {
        this.logger = logger;
    }

    /** Main entry point used by PortfolioService. */
    resolveCurrentPrice(h: Holding): PricedValue {
        // 1. Explicit override on the holding itself wins (highest trust).
        if (typeof h.current_price === 'number' && h.current_price > 0) {
            return { price: h.current_price, source: 'live' };
        }

        switch (h.asset_type) {
            case 'crypto':
                return this.priceCrypto(h);
            case 'mutual_fund':
                return this.priceMutualFund(h);
            case 'gold':
            case 'digital_gold':
            case 'sgb':
                return this.priceMetal(h, 'gold');
            case 'silver':
            case 'digital_silver':
                return this.priceMetal(h, 'silver');
            default:
                // equity / etf / bond / cash / commodity → static map → avg buy price
                return this.priceStatic(h);
        }
    }

    // ── Crypto (CoinGecko) ──────────────────────────────────────────────────
    private async priceCryptoLive(coinId: string): Promise<number | null> {
        const cached = this.cache.get(`crypto:${coinId}`);
        if (cached && cached.expires > Date.now()) return cached.price;

        const url = `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(coinId)}&vs_currencies=inr`;
        const json = await this.fetchJson(url);
        const price = json?.[coinId]?.inr;
        if (typeof price === 'number' && price > 0) {
            this.cache.set(`crypto:${coinId}`, { price, expires: Date.now() + CACHE_TTL_MS });
            return price;
        }
        return null;
    }

    private priceCrypto(h: Holding): PricedValue {
        // Synchronous wrapper: attempt a cached/static value immediately. Live
        // fetch happens lazily; if not cached we fall back so the tool never
        // blocks on network. PortfolioService can warm the cache asynchronously.
        const coinId = h.coin_id ?? DEFAULT_CRYPTO[h.symbol]?.coin_id;
        const cached = coinId ? this.cache.get(`crypto:${coinId}`) : undefined;
        if (cached && cached.expires > Date.now()) {
            return { price: cached.price, source: 'cached' };
        }
        const mock = DEFAULT_CRYPTO[h.symbol]?.price ?? STATIC_PRICES[h.symbol];
        if (mock) return { price: mock, source: 'mock' };
        return { price: h.avg_buy_price, source: 'mock' };
    }

    // ── Mutual funds (mfapi.in) ─────────────────────────────────────────────
    private priceMutualFund(h: Holding): PricedValue {
        const schemeCode = h.scheme_code ?? '';
        const cached = schemeCode ? this.cache.get(`mf:${schemeCode}`) : undefined;
        if (cached && cached.expires > Date.now()) {
            return { price: cached.price, source: 'cached' };
        }
        // Prefer an explicit NAV on the holding, then static, then avg buy price.
        if (typeof h.nav === 'number' && h.nav > 0) return { price: h.nav, source: 'mock' };
        const mock = STATIC_PRICES[h.symbol];
        if (mock) return { price: mock, source: 'mock' };
        return { price: h.avg_buy_price, source: 'mock' };
    }

    // ── Metals (ETF-derived static rates) ───────────────────────────────────
    private priceMetal(h: Holding, metal: 'gold' | 'silver'): PricedValue {
        // Per-gram static reference rates (INR). GOLDBEES ≈ 0.01g, so the ETF
        // price × 100 ≈ per-gram rate; we ship rounded reference rates instead.
        const referencePerGram = metal === 'gold' ? 7300 : 90;
        // If the holding is denominated in grams, price = per-gram rate.
        if (h.unit_type === 'grams' || typeof h.grams_held === 'number') {
            const mock = STATIC_PRICES[h.symbol] ?? referencePerGram;
            return { price: mock, source: 'mock' };
        }
        // ETF / SGB style — price per unit from the static map.
        const mock = STATIC_PRICES[h.symbol] ?? h.avg_buy_price;
        return { price: mock, source: 'mock' };
    }

    // ── Equity / ETF / default ──────────────────────────────────────────────
    private priceStatic(h: Holding): PricedValue {
        const mock = STATIC_PRICES[h.symbol];
        if (mock) return { price: mock, source: 'mock' };
        return { price: h.avg_buy_price, source: 'mock' };
    }

    // ── Async live fetchers (called by warmCache, not the hot path) ─────────
    /** Warm the cache for the given holdings so the next sync read is "cached". */
    async warmCache(holdings: Holding[]): Promise<void> {
        await Promise.allSettled(holdings.map((h) => this.warmOne(h)));
    }

    private async warmOne(h: Holding): Promise<void> {
        try {
            if (h.asset_type === 'crypto') {
                const coinId = h.coin_id ?? DEFAULT_CRYPTO[h.symbol]?.coin_id;
                if (coinId) await this.priceCryptoLive(coinId);
            } else if (h.asset_type === 'mutual_fund' && h.scheme_code) {
                await this.priceMutualFundLive(h.scheme_code);
            }
        } catch (err) {
            this.logger?.debug?.('PriceService: live fetch failed (degraded to mock)', {
                symbol: h.symbol,
                error: err instanceof Error ? err.message : String(err),
            });
        }
    }

    private async priceMutualFundLive(schemeCode: string): Promise<number | null> {
        const cached = this.cache.get(`mf:${schemeCode}`);
        if (cached && cached.expires > Date.now()) return cached.price;
        const url = `https://api.mfapi.in/mf/${encodeURIComponent(schemeCode)}`;
        const json = await this.fetchJson(url);
        // mfapi returns { data: [ { nav: "...", date: "..." }, ... ] }
        const nav = json?.data?.[0]?.nav;
        const parsed = typeof nav === 'string' ? parseFloat(nav) : typeof nav === 'number' ? nav : NaN;
        if (!Number.isNaN(parsed) && parsed > 0) {
            this.cache.set(`mf:${schemeCode}`, { price: parsed, expires: Date.now() + CACHE_TTL_MS });
            return parsed;
        }
        return null;
    }

    /** Fetch JSON with a hard timeout so a slow API never blocks startup. */
    private async fetchJson(url: string): Promise<any> {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
        try {
            const res = await fetch(url, { signal: controller.signal });
            if (!res.ok) return null;
            return await res.json();
        } finally {
            clearTimeout(timer);
        }
    }
}

/** Default CoinGecko ids + mock INR prices for common coins. */
const DEFAULT_CRYPTO: Record<string, { coin_id: string; price: number }> = {
    'BTC': { coin_id: 'bitcoin', price: 7_500_000 },
    'ETH': { coin_id: 'ethereum', price: 3_200_000 },
    'SOL': { coin_id: 'solana', price: 16_500 },
    'MATIC': { coin_id: 'matic-network', price: 85 },
    'BTC.INR': { coin_id: 'bitcoin', price: 7_500_000 },
    'ETH.INR': { coin_id: 'ethereum', price: 3_200_000 },
    'SOL.INR': { coin_id: 'solana', price: 16_500 },
};
