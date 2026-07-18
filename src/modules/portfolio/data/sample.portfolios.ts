import type { Portfolio } from './portfolio.types.js';

/**
 * Bundled sample investors — now MULTI-ASSET (equity + metals + crypto + MF).
 *
 * Each profile exercises a different part of the risk engine so the demo is
 * compelling across asset classes:
 *
 *  - `conservative` : debt MF + SGB + digital gold + bluechip equity, zero crypto
 *  - `moderate`     : equity + index MF + 10% gold + 8% crypto (BTC + ETH)
 *  - `aggressive`   : smallcap equity + 25% crypto (BTC, ETH, SOL) + minimal
 *                     metal — designed to fire multiple risk flags
 */
export const SAMPLE_PORTFOLIOS: Record<string, Portfolio> = {
    conservative: {
        investor_id: 'demo_conservative_003',
        risk_profile: 'conservative',
        investment_goal: 'capital_preservation',
        preferred_sectors: ['FMCG', 'Pharma'],
        avoid_sectors: ['Smallcap', 'Crypto'],
        source: 'bank investment statement JSON (SBI) + PhonePe digital gold',
        // Target split: ~35% equity, ~45% debt MF, ~18% metals, zero crypto.
        holdings: [
            { symbol: 'HINDUNILVR.NS', display_symbol: 'HINDUNILVR', company_name: 'Hindustan Unilever', asset_type: 'equity', quantity: 30, avg_buy_price: 2400, sector: 'FMCG', unit_type: 'shares' },
            { symbol: 'ITC.NS', display_symbol: 'ITC', company_name: 'ITC Ltd', asset_type: 'equity', quantity: 100, avg_buy_price: 420, sector: 'FMCG', unit_type: 'shares' },
            { symbol: 'SUNPHARMA.NS', display_symbol: 'SUNPHARMA', company_name: 'Sun Pharmaceutical', asset_type: 'equity', quantity: 30, avg_buy_price: 1100, sector: 'Pharma', unit_type: 'shares' },
            { symbol: 'SBIdebtMF', display_symbol: 'SBI Debt Fund', company_name: 'SBI Magnum Gilt Fund', asset_type: 'mutual_fund', quantity: 4000, avg_buy_price: 25, sector: 'Debt', unit_type: 'units', scheme_code: '119551', fund_house: 'SBI', category: 'debt', nav: 28 },
            { symbol: 'HDFCliquidMF', display_symbol: 'HDFC Liquid', company_name: 'HDFC Liquid Fund', asset_type: 'mutual_fund', quantity: 2000, avg_buy_price: 33, sector: 'Debt', unit_type: 'units', scheme_code: '118825', fund_house: 'HDFC', category: 'debt', nav: 35 },
            { symbol: 'GOLDBEES.NS', display_symbol: 'GOLDBEES', company_name: 'Nippon India Gold ETF', asset_type: 'etf', quantity: 250, avg_buy_price: 55, sector: 'Metals', unit_type: 'shares' },
            { symbol: 'SGB2028', display_symbol: 'SGB 2028', company_name: 'Sovereign Gold Bond 2028-29', asset_type: 'sgb', quantity: 6, avg_buy_price: 5000, sector: 'Metals', unit_type: 'units', form: 'sgb' },
            { symbol: 'DIGIGOLD', display_symbol: 'Digital Gold', company_name: 'Digital Gold (24K)', asset_type: 'digital_gold', quantity: 5, avg_buy_price: 5500, sector: 'Metals', unit_type: 'grams', grams_held: 5, purity: '24K', form: 'digital_gold' },
        ],
    },
    moderate: {
        investor_id: 'demo_moderate_001',
        risk_profile: 'moderate',
        investment_goal: 'long_term_growth',
        preferred_sectors: ['Banking', 'IT'],
        avoid_sectors: [],
        source: 'broker_csv (Zerodha-style) + Groww MF + CoinDCX crypto + PhonePe gold',
        // Target split: ~55% equity, ~18% MF, ~10% metals, ~8% crypto, balance cash.
        // Crypto quantities are deliberately small because per-unit prices are huge.
        holdings: [
            { symbol: 'HDFCBANK.NS', display_symbol: 'HDFCBANK', company_name: 'HDFC Bank', asset_type: 'equity', quantity: 60, avg_buy_price: 1600, sector: 'Banking', unit_type: 'shares' },
            { symbol: 'TCS.NS', display_symbol: 'TCS', company_name: 'Tata Consultancy Services', asset_type: 'equity', quantity: 30, avg_buy_price: 3550, sector: 'IT', unit_type: 'shares' },
            { symbol: 'RELIANCE.NS', display_symbol: 'RELIANCE', company_name: 'Reliance Industries', asset_type: 'equity', quantity: 50, avg_buy_price: 2500, sector: 'Energy', unit_type: 'shares' },
            { symbol: 'NIFTYIndexMF', display_symbol: 'UTI Nifty', company_name: 'UTI Nifty 50 Index Fund', asset_type: 'mutual_fund', quantity: 2500, avg_buy_price: 130, sector: 'Diversified', unit_type: 'units', scheme_code: '119839', fund_house: 'UTI', category: 'index', nav: 145 },
            { symbol: 'GOLDBEES.NS', display_symbol: 'GOLDBEES', company_name: 'Nippon India Gold ETF', asset_type: 'etf', quantity: 950, avg_buy_price: 55, sector: 'Metals', unit_type: 'shares' },
            { symbol: 'BTC', display_symbol: 'BTC', company_name: 'Bitcoin', asset_type: 'crypto', quantity: 0.0018, avg_buy_price: 5500000, sector: 'Crypto', unit_type: 'coins', coin_id: 'bitcoin', exchange_source: 'CoinDCX' },
            { symbol: 'ETH', display_symbol: 'ETH', company_name: 'Ethereum', asset_type: 'crypto', quantity: 0.022, avg_buy_price: 2200000, sector: 'Crypto', unit_type: 'coins', coin_id: 'ethereum', exchange_source: 'CoinDCX' },
        ],
    },
    aggressive: {
        investor_id: 'demo_aggressive_002',
        risk_profile: 'aggressive',
        investment_goal: 'high_growth_short_term',
        preferred_sectors: ['Smallcap', 'Energy', 'Crypto'],
        avoid_sectors: [],
        source: 'broker CSV + CoinDCX crypto (BTC, ETH, SOL) + minimal gold',
        // Target split: ~45% equity, ~40% crypto, ~5% metals. Designed to fire
        // CRYPTO_OVERWEIGHT + concentration flags clearly in the demo.
        holdings: [
            { symbol: 'RELIANCE.NS', display_symbol: 'RELIANCE', company_name: 'Reliance Industries', asset_type: 'equity', quantity: 120, avg_buy_price: 2200, sector: 'Energy', unit_type: 'shares' },
            { symbol: 'ZOMATO.NS', display_symbol: 'ZOMATO', company_name: 'Zomato Ltd', asset_type: 'equity', quantity: 400, avg_buy_price: 95, sector: 'Consumer Tech', unit_type: 'shares' },
            { symbol: 'NYKAA.NS', display_symbol: 'NYKAA', company_name: 'FSN E-Commerce (Nykaa)', asset_type: 'equity', quantity: 300, avg_buy_price: 180, sector: 'Consumer Tech', unit_type: 'shares' },
            { symbol: 'BTC', display_symbol: 'BTC', company_name: 'Bitcoin', asset_type: 'crypto', quantity: 0.0095, avg_buy_price: 5000000, sector: 'Crypto', unit_type: 'coins', coin_id: 'bitcoin', exchange_source: 'CoinDCX' },
            { symbol: 'ETH', display_symbol: 'ETH', company_name: 'Ethereum', asset_type: 'crypto', quantity: 0.12, avg_buy_price: 1800000, sector: 'Crypto', unit_type: 'coins', coin_id: 'ethereum', exchange_source: 'CoinDCX' },
            { symbol: 'SOL', display_symbol: 'SOL', company_name: 'Solana', asset_type: 'crypto', quantity: 12, avg_buy_price: 12000, sector: 'Crypto', unit_type: 'coins', coin_id: 'solana', exchange_source: 'CoinDCX' },
            { symbol: 'GOLDBEES.NS', display_symbol: 'GOLDBEES', company_name: 'Nippon India Gold ETF', asset_type: 'etf', quantity: 80, avg_buy_price: 55, sector: 'Metals', unit_type: 'shares' },
        ],
    },
};

/**
 * Static reference prices (INR) — the fallback tier of the price service.
 * Falls back to avg_buy_price when a symbol is still missing, so the server
 * always produces sensible numbers even with no API keys or network.
 */
export const STATIC_PRICES: Record<string, number> = {
    // Equity
    'HDFCBANK.NS': 1680,
    'ICICIBANK.NS': 1150,
    'TCS.NS': 3850,
    'INFY.NS': 1620,
    'RELIANCE.NS': 2750,
    'TATAPOWER.NS': 410,
    'ZOMATO.NS': 220,
    'NYKAA.NS': 195,
    'HINDUNILVR.NS': 2520,
    'ITC.NS': 460,
    'SUNPHARMA.NS': 1480,
    // ETFs
    'NIFTYBEES.NS': 268,
    'LIQUIDBEES.NS': 1000,
    'GOLDBEES.NS': 62,
    'SILVERBEES.NS': 78,
    // Mutual funds (mock NAV)
    SBIdebtMF: 28,
    HDFCliquidMF: 35,
    NIFTYIndexMF: 145,
    // Sovereign Gold Bond (mock per-unit)
    SGB2028: 6200,
    // Digital gold (per gram)
    DIGIGOLD: 7300,
    // Crypto (mock INR) — CoinGecko live fetch overrides these when reachable
    BTC: 7_500_000,
    ETH: 3_200_000,
    SOL: 16_500,
    MATIC: 85,
};
