/**
 * PortfolioPulse domain model
 *
 * A single normalized schema that all ingestion sources map into. Every tool,
 * resource, and prompt operates on these types so the analytics engine never
 * has to care where the holdings came from (broker CSV, bank JSON, manual list).
 */

export type AssetType =
    | 'equity'
    | 'etf'
    | 'mutual_fund'
    | 'bond'
    | 'cash'
    | 'commodity'
    // ── multi-asset extension ──
    | 'gold' // physical / digital gold
    | 'silver' // physical / digital silver
    | 'digital_gold' // e.g. PhonePe/GPay digital gold
    | 'digital_silver'
    | 'sgb' // Sovereign Gold Bond
    | 'crypto'; // BTC, ETH, altcoins

export type RiskProfile = 'conservative' | 'moderate' | 'aggressive';

/**
 * Derived asset-class classifier. We DO NOT store this on a holding — it is
 * computed from `asset_type` via `ASSET_CLASS` in `multi-asset.types.ts`.
 * Kept as a union so the analytics engine can switch on a small fixed set.
 */
export type AssetClass = 'equity' | 'metal' | 'crypto' | 'mutual_fund' | 'cash' | 'other';

/** A single normalized holding line. Source-agnostic. */
export interface Holding {
    /** Yahoo-style symbol, e.g. "RELIANCE.NS", "HDFCBANK.NS", "ITC.NS" */
    symbol: string;
    /** Short display symbol without the exchange suffix, e.g. "RELIANCE" */
    display_symbol?: string;
    company_name: string;
    asset_type: AssetType;
    quantity: number;
    /** Average buy price per unit, in portfolio currency (INR). */
    avg_buy_price: number;
    /** Latest price per unit (from bundled static prices or a live API). */
    current_price?: number;
    sector: string;
    // ── multi-asset extension (all optional, backward-compatible) ──
    /** Unit semantics: shares | grams | coins | units */
    unit_type?: 'shares' | 'grams' | 'coins' | 'units';
    // metals
    purity?: string; // e.g. "24K", "999"
    form?: 'digital_gold' | 'etf' | 'sgb';
    grams_held?: number;
    // crypto
    coin_id?: string; // CoinGecko id, e.g. "bitcoin"
    exchange_source?: string; // e.g. "CoinDCX", "WazirX"
    // mutual funds
    scheme_code?: string; // mfapi.in scheme code
    fund_house?: string; // e.g. "SBI", "HDFC"
    category?: 'equity' | 'debt' | 'hybrid' | 'index';
    nav?: number; // latest net asset value
    expense_ratio?: number; // TER as %
}

/** A complete investor portfolio, post-normalization. */
export interface Portfolio {
    investor_id: string;
    risk_profile: RiskProfile;
    investment_goal?: string;
    preferred_sectors?: string[];
    avoid_sectors?: string[];
    holdings: Holding[];
    /** Human label of where this portfolio was ingested from (for the demo narrative). */
    source?: string;
}

/** A single holding enriched with computed market value and weights. */
export interface HoldingMetrics extends Holding {
    current_price: number;
    market_value: number;
    cost_basis: number;
    unrealized_pl: number;
    unrealized_pl_pct: number;
    weight: number; // % of total portfolio value
    /** Where the current price came from — transparency for the demo. */
    price_source: 'live' | 'cached' | 'mock';
}
