import type { AssetClass, AssetType } from './portfolio.types.js';

/**
 * Maps a granular `asset_type` to a coarser `asset_class` for allocation /
 * risk analysis. Derived (never stored) so we have one source of truth: the
 * `asset_type` field on a holding.
 */
export const ASSET_CLASS: Record<AssetType, AssetClass> = {
    equity: 'equity',
    etf: 'equity', // equity-tracking ETFs roll up to equity; commodity ETFs handled by symbol below
    mutual_fund: 'mutual_fund',
    bond: 'mutual_fund', // debt instruments roll up to the "mutual_fund / debt" bucket
    cash: 'cash',
    commodity: 'other',
    // metals
    gold: 'metal',
    silver: 'metal',
    digital_gold: 'metal',
    digital_silver: 'metal',
    sgb: 'metal',
    // crypto
    crypto: 'crypto',
};

/**
 * A few ETF tickers actually track metals (GOLDBEES, SILVERBEES, SETFGOLD).
 * Detect them by symbol so they roll up to `metal` even though their
 * `asset_type` is `etf`. Conservative default: unknown ETFs → equity.
 */
const METAL_ETF_SYMBOLS = new Set([
    'GOLDBEES.NS',
    'SILVERBEES.NS',
    'SETFGOLD.NS',
    'HDFCGOLD.NS',
    'SBIGOLD.NS',
    'ICICIGOLD.NS',
]);

/** Resolve the asset class for a holding, accounting for metal-ETF edge cases. */
export function resolveAssetClass(asset_type: AssetType, symbol?: string): AssetClass {
    if (asset_type === 'etf' && symbol && METAL_ETF_SYMBOLS.has(symbol.toUpperCase())) {
        return 'metal';
    }
    return ASSET_CLASS[asset_type] ?? 'other';
}

/** Human-readable labels + colors for the asset-class allocation widget. */
export const ASSET_CLASS_META: Record<AssetClass, { label: string; color: string }> = {
    equity: { label: 'Equity', color: '#3b82f6' },
    metal: { label: 'Metals', color: '#f59e0b' },
    crypto: { label: 'Crypto', color: '#8b5cf6' },
    mutual_fund: { label: 'Mutual Funds', color: '#06b6d4' },
    cash: { label: 'Cash', color: '#94a3b8' },
    other: { label: 'Other', color: '#6b7280' },
};
