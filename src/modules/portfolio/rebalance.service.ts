import { Injectable } from '@nitrostack/core';
import type { RiskCheckResult, RiskFlag } from './risk.service.js';
import type { HoldingMetrics } from './data/portfolio.types.js';

export interface RebalanceResult {
    suggestions: string[];
    crypto_tax_note?: string;
    disclaimer: string;
}

/**
 * Maps risk flags + portfolio shape into concrete, educational rebalancing
 * suggestions. Everything here is framed as allocation guidance — never as
 * personalized investment advice (see disclaimer).
 */
@Injectable()
export class RebalanceService {
    suggest(metrics: HoldingMetrics[], risk: RiskCheckResult): RebalanceResult {
        const out: string[] = [];
        const flagsByCode = new Map<string, RiskFlag>();
        for (const f of risk.risk_flags) flagsByCode.set(f.code, f);

        // Single-position overweight → trim toward the limit.
        if (flagsByCode.has('SINGLE_STOCK_CONCENTRATION')) {
            const top = [...metrics].sort((a, b) => b.weight - a.weight)[0];
            out.push(
                `Trim ${top?.display_symbol ?? top?.symbol ?? 'your top holding'} toward ~${risk.risk_profile === 'aggressive' ? '25–30' : risk.risk_profile === 'moderate' ? '15–20' : '10–15'}% of portfolio value to reduce single-name risk.`,
            );
        }

        // Sector overweight → diversify across sectors.
        if (flagsByCode.has('SECTOR_CONCENTRATION')) {
            out.push('Reduce your largest sector allocation toward the threshold for your profile and redeploy across uncorrelated sectors.');
        }

        // Underdiversified → broaden the basket.
        if (flagsByCode.has('UNDERDIVERSIFIED')) {
            out.push('Broaden the portfolio with additional names or a broad-market index fund to improve diversification.');
        }

        // Equity / profile mismatch → dial down risk assets.
        if (flagsByCode.has('PROFILE_MISMATCH')) {
            out.push(
                `Your equity allocation exceeds the ${risk.risk_profile} ceiling — consider adding debt MF / liquid exposure to better match your risk profile.`,
            );
        }

        // ── Multi-asset suggestions ──
        // Crypto overweight → trim and add a hedge.
        if (flagsByCode.has('CRYPTO_OVERWEIGHT')) {
            const cryptoPct = risk.asset_class_exposure.crypto ?? 0;
            const ceiling = risk.risk_profile === 'aggressive' ? '35%' : risk.risk_profile === 'moderate' ? '15%' : '5%';
            out.push(
                `Trim crypto from ${cryptoPct.toFixed(0)}% toward your ${ceiling} ceiling. Recall crypto gains are taxed at a flat 30% (Section 115BBH) with 1% TDS — booking some profits also improves after-tax diversification.`,
            );
        }

        // No inflation hedge → suggest gold/SGB.
        if (flagsByCode.has('NO_INFLATION_HEDGE')) {
            out.push(
                'Add a modest metals sleeve (~5–15%) via gold ETF (GOLDBEES) or a Sovereign Gold Bond for inflation/currency hedge.',
            );
        }

        // Over-hedged → rebalance out of metals.
        if (flagsByCode.has('OVER_HEDGED')) {
            out.push('Reduce metals allocation toward your profile ceiling — excessive hedging can drag long-term growth.');
        }

        // Single asset class → diversify across classes.
        if (flagsByCode.has('SINGLE_ASSET_CLASS')) {
            out.push('Diversify across asset classes — combine equity with metals (hedge) and a mutual-fund core for resilience.');
        }

        // Broad-based hygiene hint if the portfolio is otherwise clean.
        if (out.length === 0) {
            out.push('Portfolio looks well-balanced for your profile. Maintain periodic rebalancing (e.g. quarterly) and avoid tactical overconcentration.');
        }

        // Always cap at 3 crisp, demo-friendly suggestions.
        const suggestions = out.slice(0, 3);

        // Attach a crypto-tax note whenever crypto is actually held.
        const result: RebalanceResult = {
            suggestions,
            disclaimer:
                'Educational allocation guidance only — not investment advice. Consult a SEBI-registered investment adviser before acting.',
        };
        if ((risk.asset_class_exposure.crypto ?? 0) > 0) {
            result.crypto_tax_note =
                'Crypto holdings are taxed at a flat 30% under Section 115BBH (no slab benefit, no loss set-off) with 1% TDS on transfers. Factor this into any rebalancing decision.';
        }
        return result;
    }
}
