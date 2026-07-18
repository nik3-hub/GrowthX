/**
 * Transparent, rule-based risk thresholds used by `risk_check`.
 *
 * Exposed verbatim through the `resource://methodology/risk-rules` and
 * `resource://methodology/asset-class-rules` resources so judges can inspect
 * exactly how the risk score is derived — no black box.
 */
export interface RiskRules {
    /** Max acceptable weight (%) for any single holding, by investor risk profile. */
    single_holding_max_percent: Record<string, number>;
    /** Max acceptable allocation (%) to any one sector, by risk profile. */
    sector_max_percent: Record<string, number>;
    /** Minimum number of distinct holdings for adequate diversification. */
    min_distinct_holdings: number;
    /** Max acceptable total allocation to pure equities for each profile. */
    equity_max_percent: Record<string, number>;
    /** If unrealized loss exceeds this % of holdings, flag a review. */
    loss_review_threshold_pct: number;
    // ── multi-asset guardrails ──
    /** Max crypto allocation (%) by risk profile. */
    crypto_max_percent: Record<string, number>;
    /** Max metals (gold + silver) allocation (%) by risk profile. */
    metal_max_percent: Record<string, number>;
    /** Below this metals %, flag "no inflation hedge". */
    metal_min_hedge_percent: number;
}

export const RISK_RULES: RiskRules = {
    single_holding_max_percent: { conservative: 15, moderate: 20, aggressive: 30 },
    sector_max_percent: { conservative: 25, moderate: 35, aggressive: 50 },
    min_distinct_holdings: 5,
    equity_max_percent: { conservative: 50, moderate: 80, aggressive: 100 },
    loss_review_threshold_pct: 50,
    crypto_max_percent: { conservative: 5, moderate: 15, aggressive: 35 },
    metal_max_percent: { conservative: 30, moderate: 25, aggressive: 15 },
    metal_min_hedge_percent: 5,
};
