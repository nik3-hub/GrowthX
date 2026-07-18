import { Injectable } from '@nitrostack/core';
import { SAMPLE_PORTFOLIOS } from './data/sample.portfolios.js';
import { resolveAssetClass, ASSET_CLASS_META } from './data/multi-asset.types.js';
import type { AssetClass, Holding, HoldingMetrics, Portfolio, RiskProfile } from './data/portfolio.types.js';
import { PriceService } from './services/price.service.js';

/**
 * Core portfolio analytics engine.
 *
 * Responsible for: loading sample investors, resolving current prices (via the
 * PriceService adapter), and computing the unified snapshot (value, P/L,
 * weights, sector + asset-class allocation). Kept deliberately pure &
 * dependency-free beyond the injected PriceService so it is trivial to test.
 */
@Injectable()
export class PortfolioService {
    constructor(private readonly priceService: PriceService) {}

    /** Load a bundled sample portfolio by profile key. */
    getSamplePortfolio(profile: string): Portfolio | undefined {
        return SAMPLE_PORTFOLIOS[profile];
    }

    /** All available sample profile keys (moderate / aggressive / conservative). */
    listSampleProfiles(): string[] {
        return Object.keys(SAMPLE_PORTFOLIOS);
    }

    /** Resolve a "current price" for a holding via the price-service adapter. */
    resolveCurrentPrice(h: Holding): { price: number; source: 'live' | 'cached' | 'mock' } {
        return this.priceService.resolveCurrentPrice(h);
    }

    /**
     * Enrich every holding with market value, cost basis, unrealized P/L and
     * its portfolio weight (% of total). Also tags each holding with the
     * price_source so the demo can show live vs mock provenance.
     */
    computeMetrics(portfolio: Portfolio): HoldingMetrics[] {
        const enriched = portfolio.holdings.map((h) => {
            const { price: current_price, source } = this.priceService.resolveCurrentPrice(h);
            const market_value = current_price * h.quantity;
            const cost_basis = h.avg_buy_price * h.quantity;
            const unrealized_pl = market_value - cost_basis;
            return {
                ...h,
                current_price,
                market_value,
                cost_basis,
                unrealized_pl,
                unrealized_pl_pct: cost_basis > 0 ? (unrealized_pl / cost_basis) * 100 : 0,
                weight: 0, // filled in after we know the total
                price_source: source,
            };
        });

        const totalValue = enriched.reduce((s, h) => s + h.market_value, 0) || 1;
        for (const h of enriched) {
            h.weight = (h.market_value / totalValue) * 100;
        }
        return enriched;
    }

    /** Total current market value of a portfolio. */
    totalValue(metrics: HoldingMetrics[]): number {
        return metrics.reduce((s, h) => s + h.market_value, 0);
    }

    /** Total invested (cost basis) of a portfolio. */
    totalCost(metrics: HoldingMetrics[]): number {
        return metrics.reduce((s, h) => s + h.cost_basis, 0);
    }

    /** Sector -> allocation %, sorted high → low. */
    sectorAllocation(metrics: HoldingMetrics[]): Array<{ sector: string; percent: number }> {
        const totals: Record<string, number> = {};
        const grand = metrics.reduce((s, h) => s + h.market_value, 0) || 1;
        for (const h of metrics) {
            totals[h.sector] = (totals[h.sector] ?? 0) + h.market_value;
        }
        return Object.entries(totals)
            .map(([sector, value]) => ({ sector, percent: +((value / grand) * 100).toFixed(1) }))
            .sort((a, b) => b.percent - a.percent);
    }

    /**
     * Asset-class allocation % (equity vs metals vs crypto vs MF vs cash),
     * sorted high → low. The multi-asset headline metric for the dashboard.
     */
    assetClassAllocation(metrics: HoldingMetrics[]): Array<{ asset_class: AssetClass; label: string; color: string; percent: number }> {
        const totals: Record<string, number> = {};
        const grand = metrics.reduce((s, h) => s + h.market_value, 0) || 1;
        for (const h of metrics) {
            const cls = resolveAssetClass(h.asset_type, h.symbol);
            totals[cls] = (totals[cls] ?? 0) + h.market_value;
        }
        return Object.entries(totals)
            .map(([cls, value]) => {
                const meta = ASSET_CLASS_META[cls as AssetClass] ?? ASSET_CLASS_META.other;
                return {
                    asset_class: cls as AssetClass,
                    label: meta.label,
                    color: meta.color,
                    percent: +((value / grand) * 100).toFixed(1),
                };
            })
            .sort((a, b) => b.percent - a.percent);
    }

    /** Allocation % for a single asset class (used by risk rules). */
    assetClassPercent(metrics: HoldingMetrics[], cls: AssetClass): number {
        const grand = metrics.reduce((s, h) => s + h.market_value, 0) || 1;
        const val = metrics
            .filter((h) => resolveAssetClass(h.asset_type, h.symbol) === cls)
            .reduce((s, h) => s + h.market_value, 0);
        return +((val / grand) * 100).toFixed(1);
    }

    /** Top-N holdings by portfolio weight, desc. */
    topHoldings(metrics: HoldingMetrics[], n = 3): HoldingMetrics[] {
        return [...metrics].sort((a, b) => b.weight - a.weight).slice(0, n);
    }

    /** Total equity allocation (%) — used for risk-profile mismatch checks. */
    equityPercent(metrics: HoldingMetrics[]): number {
        return this.assetClassPercent(metrics, 'equity');
    }

    /** Validate a risk profile string against the known set. */
    normalizeProfile(profile?: string): RiskProfile {
        const p = (profile ?? 'moderate').toLowerCase();
        if (p === 'conservative' || p === 'aggressive') return p;
        return 'moderate';
    }
}
