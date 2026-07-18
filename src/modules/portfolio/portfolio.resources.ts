import { ResourceDecorator as Resource, ExecutionContext, Injectable } from '@nitrostack/core';
import { PortfolioService } from './portfolio.service.js';
import { RISK_RULES } from './data/risk.rules.js';
import { STATIC_REGULATIONS } from './data/regulations.js';
import { MARKET_WATCHLIST } from './data/news.js';
import { ASSET_CLASS_META } from './data/multi-asset.types.js';

/**
 * MCP Resources — static / semi-static domain data judges can inspect directly
 * via `resources/read`. Exposing these (not just tools) satisfies the MCP
 * "multiple primitives" requirement and makes the domain model transparent.
 *
 * All resources return a plain object; the framework auto-wraps it into a
 * { type: 'json', data } ResourceContent.
 */
@Injectable({ deps: [PortfolioService] })
export class PortfolioResources {
    constructor(private readonly portfolioService: PortfolioService) {}

    /** 1. A representative moderate investor profile. */
    @Resource({
        uri: 'resource://sample-portfolios/moderate-investor',
        name: 'Moderate Investor Sample Portfolio',
        description:
            'Full normalized holdings + profile for the bundled "moderate" sample investor. ' +
            'Useful as a reference for the portfolio_summary / risk_check tools.',
        mimeType: 'application/json',
    })
    async moderateInvestor(_uri: string, _ctx: ExecutionContext) {
        const p = this.portfolioService.getSamplePortfolio('moderate')!;
        return p;
    }

    /** 2. A representative aggressive investor profile. */
    @Resource({
        uri: 'resource://sample-portfolios/aggressive-investor',
        name: 'Aggressive Investor Sample Portfolio',
        description:
            'Full normalized holdings + profile for the bundled "aggressive" sample investor — ' +
            'concentrated, single-stock heavy, designed to exercise the risk engine.',
        mimeType: 'application/json',
    })
    async aggressiveInvestor(_uri: string, _ctx: ExecutionContext) {
        const p = this.portfolioService.getSamplePortfolio('aggressive')!;
        return p;
    }

    /** 3. Market watchlist — symbols on PortfolioPulse\u2019s radar. */
    @Resource({
        uri: 'resource://market/watchlist',
        name: 'Market Watchlist',
        description: 'Symbols on the PortfolioPulse market radar, with sector tags.',
        mimeType: 'application/json',
    })
    async marketWatchlist(_uri: string, _ctx: ExecutionContext) {
        return { watchlist: MARKET_WATCHLIST, count: MARKET_WATCHLIST.length };
    }

    /** 4. Curated SEBI / RBI regulatory snippets. */
    @Resource({
        uri: 'resource://regulations/sebi-rbi-snippets',
        name: 'SEBI / RBI Regulatory Snippets',
        description:
            'Curated knowledge pack of recent SEBI / RBI / Ministry-of-Finance policy updates, ' +
            'each tagged with the sectors it affects. Source data for the regulatory_alerts tool.',
        mimeType: 'application/json',
    })
    async regulatorySnippets(_uri: string, _ctx: ExecutionContext) {
        return { regulations: STATIC_REGULATIONS, count: STATIC_REGULATIONS.length };
    }

    /** 5. Risk methodology — the exact rules behind the risk_check score. */
    @Resource({
        uri: 'resource://methodology/risk-rules',
        name: 'Risk Scoring Methodology',
        description:
            'The transparent thresholds and deduction rules used by the risk_check tool to derive its 0–100 score. ' +
            'No black box — the scoring methodology is fully auditable.',
        mimeType: 'application/json',
    })
    async riskRules(_uri: string, _ctx: ExecutionContext) {
        return {
            rules: RISK_RULES,
            methodology: [
                'Start at 100.',
                '−15 (critical) / −8 (warning) per single-position holding above the profile limit.',
                '−10 per sector above the profile sector limit.',
                '−7 if fewer than min_distinct_holdings.',
                '−12 if equity allocation exceeds the profile equity ceiling.',
                '−12 (critical) / −8 (warning) if crypto exceeds the profile crypto ceiling.',
                '−4 if metals below the inflation-hedge minimum; −6 if metals above the ceiling.',
                '−6 if the entire portfolio is a single asset class.',
                '−5 if a majority of holdings are in loss.',
                'Risk level: low ≥75, medium 50–74, high <50.',
            ],
        };
    }

    /** 6. Asset-class allocation guardrails — multi-asset reference. */
    @Resource({
        uri: 'resource://methodology/asset-class-rules',
        name: 'Asset-Class Allocation Guardrails',
        description:
            'Recommended allocation bands per asset class (equity / metals / crypto / mutual funds) for each risk profile. ' +
            'The reference table behind the multi-asset risk rules and rebalance suggestions.',
        mimeType: 'application/json',
    })
    async assetClassRules(_uri: string, _ctx: ExecutionContext) {
        return {
            guardrails: {
                conservative: { equity: '30–50', mutual_fund: '30–50', metals: '10–20', crypto: '0–5' },
                moderate: { equity: '45–65', mutual_fund: '15–25', metals: '5–15', crypto: '5–15' },
                aggressive: { equity: '50–70', mutual_fund: '0–10', metals: '0–10', crypto: '15–35' },
            },
            ceilings: {
                crypto_max_percent: RISK_RULES.crypto_max_percent,
                metal_max_percent: RISK_RULES.metal_max_percent,
                equity_max_percent: RISK_RULES.equity_max_percent,
                metal_min_hedge_percent: RISK_RULES.metal_min_hedge_percent,
            },
            crypto_tax_note:
                'Crypto gains are taxed at a flat 30% (Section 115BBH) with a 1% TDS on transfers. Losses cannot be set off against any other income.',
            asset_class_legend: ASSET_CLASS_META,
        };
    }
}
