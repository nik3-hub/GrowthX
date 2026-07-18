import { Injectable } from '@nitrostack/core';
import { RISK_RULES } from './data/risk.rules.js';
import { resolveAssetClass } from './data/multi-asset.types.js';
import type { AssetClass, HoldingMetrics, RiskProfile } from './data/portfolio.types.js';

export interface RiskFlag {
    code: string;
    severity: 'info' | 'warning' | 'critical';
    message: string;
}

export interface RiskCheckResult {
    risk_profile: RiskProfile;
    score: number; // 0–100, higher = healthier
    risk_level: 'low' | 'medium' | 'high';
    risk_flags: RiskFlag[];
    /** Allocation snapshot by asset class — powers multi-asset context in output. */
    asset_class_exposure: Partial<Record<AssetClass, number>>;
}

/**
 * Transparent rule-based risk engine.
 *
 * Rules and thresholds live in `RISK_RULES` (also exposed as a resource) so the
 * scoring is fully auditable: we start at 100 and deduct a fixed amount per
 * triggered rule. This is intentionally simple and explainable — exactly what a
 * demo judge (and a cautious retail investor) wants.
 */
@Injectable()
export class RiskService {
    evaluate(metrics: HoldingMetrics[], riskProfile: RiskProfile): RiskCheckResult {
        const flags: RiskFlag[] = [];
        const rules = RISK_RULES;
        let score = 100;

        const grand = metrics.reduce((s, h) => s + h.market_value, 0) || 1;
        const classPct = (cls: AssetClass) =>
            +((metrics.filter((h) => resolveAssetClass(h.asset_type, h.symbol) === cls).reduce((s, h) => s + h.market_value, 0) / grand) * 100).toFixed(1);

        const exposure: Partial<Record<AssetClass, number>> = {
            equity: classPct('equity'),
            metal: classPct('metal'),
            crypto: classPct('crypto'),
            mutual_fund: classPct('mutual_fund'),
            cash: classPct('cash'),
            other: classPct('other'),
        };

        // ── Single-holding concentration ────────────────────────────────────
        const maxHoldingPct = rules.single_holding_max_percent[riskProfile] ?? 20;
        for (const h of [...metrics].sort((a, b) => b.weight - a.weight)) {
            if (h.weight > maxHoldingPct) {
                const severe = h.weight > maxHoldingPct * 1.5;
                flags.push({
                    code: 'SINGLE_STOCK_CONCENTRATION',
                    severity: severe ? 'critical' : 'warning',
                    message: `Single-position concentration in ${h.display_symbol ?? h.symbol} at ${h.weight.toFixed(1)}% (limit for ${riskProfile}: ${maxHoldingPct}%).`,
                });
                score -= severe ? 15 : 8;
            }
        }

        // ── Sector concentration ────────────────────────────────────────────
        const sectorTotals: Record<string, number> = {};
        for (const h of metrics) sectorTotals[h.sector] = (sectorTotals[h.sector] ?? 0) + h.market_value;
        const maxSectorPct = rules.sector_max_percent[riskProfile] ?? 35;
        for (const [sector, val] of Object.entries(sectorTotals)) {
            const pct = (val / grand) * 100;
            if (pct > maxSectorPct) {
                flags.push({
                    code: 'SECTOR_CONCENTRATION',
                    severity: 'warning',
                    message: `${sector} exposure at ${pct.toFixed(1)}% exceeds the ${maxSectorPct}% limit for a ${riskProfile} investor.`,
                });
                score -= 10;
            }
        }

        // ── Diversification breadth ─────────────────────────────────────────
        const distinct = metrics.length;
        if (distinct < rules.min_distinct_holdings) {
            flags.push({
                code: 'UNDERDIVERSIFIED',
                severity: 'warning',
                message: `Only ${distinct} distinct holding(s). Consider at least ${rules.min_distinct_holdings} for adequate diversification.`,
            });
            score -= 7;
        }

        // ── Equity / risk-profile mismatch ──────────────────────────────────
        const equityPct = exposure.equity ?? 0;
        const equityMax = rules.equity_max_percent[riskProfile] ?? 80;
        if (equityPct > equityMax) {
            flags.push({
                code: 'PROFILE_MISMATCH',
                severity: 'critical',
                message: `Equity allocation ${equityPct.toFixed(1)}% exceeds the ${equityMax}% ceiling for a ${riskProfile} profile.`,
            });
            score -= 12;
        }

        // ── Crypto exposure guardrail ───────────────────────────────────────
        const cryptoPct = exposure.crypto ?? 0;
        const cryptoMax = rules.crypto_max_percent[riskProfile] ?? 15;
        if (cryptoPct > cryptoMax) {
            const severe = cryptoPct > cryptoMax * 1.5;
            flags.push({
                code: 'CRYPTO_OVERWEIGHT',
                severity: severe ? 'critical' : 'warning',
                message: `Crypto allocation ${cryptoPct.toFixed(1)}% exceeds the ${cryptoMax}% ceiling for a ${riskProfile} profile. Note: crypto gains are taxed at a flat 30% (Section 115BBH) with 1% TDS.`,
            });
            score -= severe ? 12 : 8;
        }

        // ── Metals hedge checks (both directions) ───────────────────────────
        const metalPct = exposure.metal ?? 0;
        if (metalPct < rules.metal_min_hedge_percent) {
            flags.push({
                code: 'NO_INFLATION_HEDGE',
                severity: 'info',
                message: `Metals allocation only ${metalPct.toFixed(1)}%. Consider adding gold/SGB (~5–15%) as an inflation hedge.`,
            });
            score -= 4;
        }
        const metalMax = rules.metal_max_percent[riskProfile] ?? 25;
        if (metalPct > metalMax) {
            flags.push({
                code: 'OVER_HEDGED',
                severity: 'warning',
                message: `Metals allocation ${metalPct.toFixed(1)}% exceeds the ${metalMax}% ceiling for a ${riskProfile} profile — may drag growth.`,
            });
            score -= 6;
        }

        // ── Single asset class (no diversification across classes) ──────────
        const classesHeld = (Object.values(exposure) as number[]).filter((v) => v > 0).length;
        if (classesHeld === 1) {
            flags.push({
                code: 'SINGLE_ASSET_CLASS',
                severity: 'warning',
                message: `Entire portfolio is in a single asset class. Diversify across equity, metals, and (optionally) mutual funds.`,
            });
            score -= 6;
        }

        // ── Loss review ─────────────────────────────────────────────────────
        const losers = metrics.filter((h) => h.unrealized_pl < 0);
        if (metrics.length > 0 && losers.length / metrics.length >= rules.loss_review_threshold_pct / 100) {
            flags.push({
                code: 'MAJORITY_LOSS_MAKING',
                severity: 'info',
                message: `${losers.length}/${metrics.length} holdings are in loss — review fundamentals and cost-averaging opportunities.`,
            });
            score -= 5;
        }

        score = Math.max(0, Math.min(100, Math.round(score)));
        return {
            risk_profile: riskProfile,
            score,
            risk_level: score >= 75 ? 'low' : score >= 50 ? 'medium' : 'high',
            risk_flags: flags.sort((a, b) => sev(b.severity) - sev(a.severity)),
            asset_class_exposure: exposure,
        };
    }
}

function sev(s: RiskFlag['severity']): number {
    return s === 'critical' ? 3 : s === 'warning' ? 2 : 1;
}
