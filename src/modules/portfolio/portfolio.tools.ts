import { ToolDecorator as Tool, Widget, ExecutionContext, Injectable, z } from '@nitrostack/core';
import { PortfolioService } from './portfolio.service.js';
import { RiskService } from './risk.service.js';
import { NewsService } from './news.service.js';
import { RebalanceService } from './rebalance.service.js';
import type { Holding, Portfolio } from './data/portfolio.types.js';

/**
 * Widget metadata for the NitroStudio visual client. Each @Tool below that
 * produces visual output is paired with a @Widget decorator pointing at a
 * Next.js route under src/widgets/app/. NitroStudio renders that route with
 * the tool's returned data injected via the widget SDK.
 */
function portfolioWidget(route: string) {
    return {
        route,
        prefersBorder: true,
    };
}

// ─── Input Schemas ──────────────────────────────────────────────────────────

const ProfileSchema = z.object({
    profile: z
        .enum(['moderate', 'aggressive', 'conservative'])
        .optional()
        .describe('Which bundled sample investor to load. Defaults to "moderate".'),
});

const PortfolioSummarySchema = z.object({
    profile: z
        .enum(['moderate', 'aggressive', 'conservative'])
        .optional()
        .describe('Load a bundled sample portfolio by profile. Mutually exclusive with "holdings".'),
    holdings: z
        .array(
            z.object({
                symbol: z.string(),
                display_symbol: z.string().optional(),
                company_name: z.string(),
                asset_type: z.enum(['equity', 'etf', 'mutual_fund', 'bond', 'cash', 'commodity']).optional(),
                quantity: z.number().min(0),
                avg_buy_price: z.number().min(0),
                current_price: z.number().min(0).optional(),
                sector: z.string(),
            }),
        )
        .optional()
        .describe('Inline holdings to analyze instead of a bundled profile.'),
});

const RelevantNewsSchema = z.object({
    profile: z
        .enum(['moderate', 'aggressive', 'conservative'])
        .optional()
        .describe('Use the held symbols/sectors of this bundled investor.'),
    symbols: z.array(z.string()).optional().describe('Explicit symbols to match news against.'),
    sectors: z.array(z.string()).optional().describe('Explicit sectors to match news against.'),
    limit: z.number().int().min(1).max(20).optional().describe('Max articles to return (default 6).'),
});

const RiskSchema = z.object({
    profile: z.enum(['moderate', 'aggressive', 'conservative']).optional(),
    holdings: z.array(
        z.object({
            symbol: z.string(),
            display_symbol: z.string().optional(),
            company_name: z.string(),
            asset_type: z.enum(['equity', 'etf', 'mutual_fund', 'bond', 'cash', 'commodity']).optional(),
            quantity: z.number().min(0),
            avg_buy_price: z.number().min(0),
            current_price: z.number().min(0).optional(),
            sector: z.string(),
        }),
    ).optional(),
});

const RegulatorySchema = z.object({
    profile: z
        .enum(['moderate', 'aggressive', 'conservative'])
        .optional()
        .describe('Match regulations against this investor\u2019s held sectors.'),
    sectors: z
        .array(z.string())
        .optional()
        .describe('Explicit sectors to match regulations against.'),
});

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Build a Portfolio object from either a bundled profile or inline holdings.
 *  Inline holdings arrive from zod with optional fields, so we normalize the
 *  few that the analytics engine treats as required (asset_type) here. */
function resolvePortfolio(
    args: { profile?: string; holdings?: Array<Omit<Holding, 'asset_type'> & { asset_type?: Holding['asset_type'] }> },
    service: PortfolioService,
): Portfolio {
    if (args.holdings && args.holdings.length > 0) {
        const profile = service.normalizeProfile(args.profile);
        const holdings: Holding[] = args.holdings.map((h) => ({
            ...h,
            asset_type: h.asset_type ?? 'equity',
        }));
        return {
            investor_id: 'inline_user',
            risk_profile: profile,
            holdings,
            source: 'inline_holdings',
        };
    }
    const p = service.getSamplePortfolio(args.profile ?? 'moderate');
    if (!p) {
        throw new Error(`Unknown profile "${args.profile}". Available: ${service.listSampleProfiles().join(', ')}.`);
    }
    return p;
}

// ─── Tools Controller ───────────────────────────────────────────────────────

@Injectable({ deps: [PortfolioService, RiskService, NewsService, RebalanceService] })
export class PortfolioTools {
    constructor(
        private readonly portfolioService: PortfolioService,
        private readonly riskService: RiskService,
        private readonly newsService: NewsService,
        private readonly rebalanceService: RebalanceService,
    ) {}

    /** 1. load_sample_portfolio */
    @Tool({
        name: 'load_sample_portfolio',
        description:
            'Load one of PortfolioPulse\u2019s bundled sample investor portfolios (moderate / aggressive / conservative). ' +
            'Returns the normalized holdings and profile so a client can quickly demo the rest of the tools.',
        inputSchema: ProfileSchema,
        examples: {
            request: { profile: 'moderate' },
            response: {
                investor_id: 'demo_moderate_001',
                risk_profile: 'moderate',
                holdings: [{ symbol: 'HDFCBANK.NS', company_name: 'HDFC Bank', sector: 'Banking', quantity: 15, avg_buy_price: 1600 }],
            },
        },
    })
    @Widget(portfolioWidget('holdings-list'))
    async loadSamplePortfolio(args: z.infer<typeof ProfileSchema>, ctx: ExecutionContext) {
        const profile = args.profile ?? 'moderate';
        const p = this.portfolioService.getSamplePortfolio(profile);
        if (!p) {
            throw new Error(`Unknown profile "${profile}". Available: ${this.portfolioService.listSampleProfiles().join(', ')}.`);
        }
        ctx.logger.info('Loaded sample portfolio', { profile, holdings: p.holdings.length });
        return {
            investor_id: p.investor_id,
            risk_profile: p.risk_profile,
            investment_goal: p.investment_goal,
            preferred_sectors: p.preferred_sectors,
            source: p.source,
            holdings: p.holdings,
        };
    }

    /** 2. portfolio_summary */
    @Tool({
        name: 'portfolio_summary',
        description:
            'Compute a unified summary of an investor portfolio: total value, invested cost, unrealized P/L, ' +
            'sector allocation, top holdings by weight, and concentration alerts. Pass either a bundled "profile" ' +
            'or inline "holdings".',
        inputSchema: PortfolioSummarySchema,
        examples: {
            request: { profile: 'moderate' },
            response: {
                total_value: 134800,
                total_cost: 124300,
                unrealized_pl: 10500,
                pl_percent: 8.45,
                top_holdings: [{ symbol: 'TCS.NS', weight: 22.8 }],
                sector_allocation: [{ sector: 'Banking', percent: 36.4 }],
                alerts: ['Banking exposure is above 35%'],
            },
        },
    })
    @Widget(portfolioWidget('portfolio-dashboard'))
    async portfolioSummary(args: z.infer<typeof PortfolioSummarySchema>, ctx: ExecutionContext) {
        const portfolio = resolvePortfolio(args, this.portfolioService);
        const metrics = this.portfolioService.computeMetrics(portfolio);

        const totalValue = this.portfolioService.totalValue(metrics);
        const totalCost = this.portfolioService.totalCost(metrics);
        const pl = totalValue - totalCost;
        const plPct = totalCost > 0 ? +((pl / totalCost) * 100).toFixed(2) : 0;

        const top = this.portfolioService.topHoldings(metrics, 3).map((h) => ({
            symbol: h.symbol,
            display_symbol: h.display_symbol ?? h.symbol,
            company_name: h.company_name,
            weight: +h.weight.toFixed(1),
            market_value: Math.round(h.market_value),
            unrealized_pl_pct: +h.unrealized_pl_pct.toFixed(1),
        }));

        const sectorAllocation = this.portfolioService.sectorAllocation(metrics);
        const assetClassAllocation = this.portfolioService.assetClassAllocation(metrics);
        const equityPct = this.portfolioService.equityPercent(metrics);

        // Price-provenance summary (how many holdings used live vs mock prices).
        const priceSources = metrics.reduce<Record<string, number>>((acc, h) => {
            acc[h.price_source] = (acc[h.price_source] ?? 0) + 1;
            return acc;
        }, {});

        // Light-weight concentration alerts (deeper analysis lives in risk_check).
        const alerts: string[] = [];
        const top1 = metrics[0] ? [...metrics].sort((a, b) => b.weight - a.weight)[0] : undefined;
        if (top1 && top1.weight > 25) {
            alerts.push(`Top holding ${top1.display_symbol ?? top1.symbol} is ${(top1.weight).toFixed(1)}% of the portfolio — concentrated.`);
        }
        const topSector = sectorAllocation[0];
        if (topSector && topSector.percent > 35) {
            alerts.push(`${topSector.sector} exposure is ${(topSector.percent).toFixed(1)}% — sector-concentrated.`);
        }
        const cryptoClass = assetClassAllocation.find((a) => a.asset_class === 'crypto');
        if (cryptoClass && cryptoClass.percent > 15) {
            alerts.push(`Crypto exposure is ${cryptoClass.percent}% — high volatility; taxed at flat 30% + 1% TDS.`);
        }

        ctx.logger.info('Computed portfolio summary', {
            investor: portfolio.investor_id,
            totalValue,
            holdings: metrics.length,
            assetClasses: assetClassAllocation.length,
        });

        return {
            investor_id: portfolio.investor_id,
            risk_profile: portfolio.risk_profile,
            currency: 'INR',
            total_value: Math.round(totalValue),
            total_cost: Math.round(totalCost),
            unrealized_pl: Math.round(pl),
            pl_percent: plPct,
            equity_percent: equityPct,
            top_holdings: top,
            sector_allocation: sectorAllocation,
            asset_class_allocation: assetClassAllocation,
            price_sources: priceSources,
            alerts,
        };
    }

    /** 3. relevant_news */
    @Tool({
        name: 'relevant_news',
        description:
            'Fetch and rank financial news relevant to the investor\u2019s held securities and sector exposures, ' +
            'with a plain-language reason explaining why each item matters. This is PortfolioPulse\u2019s key ' +
            'differentiator vs. a generic finance feed: it filters noise down to what affects THIS portfolio.',
        inputSchema: RelevantNewsSchema,
        examples: {
            request: { profile: 'moderate' },
            response: {
                articles: [
                    {
                        title: 'HDFC Bank Q1 net profit beats estimates',
                        relevance: 'high',
                        linked_holdings: ['HDFCBANK.NS'],
                        reason: 'Directly references HDFCBANK.NS held in your portfolio.',
                    },
                ],
            },
        },
    })
    @Widget(portfolioWidget('news-feed'))
    async relevantNews(args: z.infer<typeof RelevantNewsSchema>, ctx: ExecutionContext) {
        // Resolve which symbols + sectors to match against.
        let symbols = args.symbols ?? [];
        let sectors = args.sectors ?? [];
        if ((!symbols.length || !sectors.length) && args.profile) {
            const p = this.portfolioService.getSamplePortfolio(args.profile);
            if (!p) {
                throw new Error(`Unknown profile "${args.profile}".`);
            }
            if (!symbols.length) symbols = p.holdings.map((h) => h.symbol);
            if (!sectors.length) sectors = Array.from(new Set(p.holdings.map((h) => h.sector)));
        }
        if (!symbols.length && !sectors.length) {
            const p = this.portfolioService.getSamplePortfolio('moderate')!;
            symbols = p.holdings.map((h) => h.symbol);
            sectors = Array.from(new Set(p.holdings.map((h) => h.sector)));
        }

        const ranked = this.newsService.rankNews(this.newsService.bundledNews(), symbols, sectors, args.limit ?? 6);

        ctx.logger.info('Ranked relevant news', {
            matchedArticles: ranked.length,
            symbols: symbols.length,
            sectors,
        });

        return {
            matched_against: { symbols, sectors },
            total_returned: ranked.length,
            articles: ranked.map((a) => ({
                id: a.id,
                title: a.title,
                summary: a.summary,
                source: a.source,
                url: a.url,
                published_at: a.published_at,
                relevance: a.relevance,
                relevance_score: a.relevance_score,
                linked_holdings: a.linked_holdings,
                reason: a.reason,
            })),
        };
    }

    /** 4. risk_check */
    @Tool({
        name: 'risk_check',
        description:
            'Evaluate portfolio diversification, single-stock & sector concentration, equity-vs-profile mismatch, ' +
            'and breadth, using transparent rule-based checks. Returns a 0–100 risk health score (higher = healthier), ' +
            'a risk level, and human-readable flags. Pass either a bundled "profile" or inline "holdings".',
        inputSchema: RiskSchema,
        examples: {
            request: { profile: 'aggressive' },
            response: {
                risk_profile: 'aggressive',
                score: 58,
                risk_level: 'medium',
                risk_flags: [{ code: 'SINGLE_STOCK_CONCENTRATION', severity: 'warning', message: 'Single-stock concentration in RELIANCE at 31.0%.' }],
            },
        },
    })
    @Widget(portfolioWidget('risk-scorecard'))
    async riskCheck(args: z.infer<typeof RiskSchema>, ctx: ExecutionContext) {
        const portfolio = resolvePortfolio(args, this.portfolioService);
        const metrics = this.portfolioService.computeMetrics(portfolio);
        const result = this.riskService.evaluate(metrics, portfolio.risk_profile);

        ctx.logger.info('Risk check complete', {
            investor: portfolio.investor_id,
            score: result.score,
            flags: result.risk_flags.length,
        });

        return result;
    }

    /** 5. rebalance_suggestion */
    @Tool({
        name: 'rebalance_suggestion',
        description:
            'Generate educational rebalancing suggestions that improve diversification and align portfolio exposures ' +
            'with the investor\u2019s risk profile. Maps the findings from a risk_check into concrete, actionable guidance. ' +
            'Not investment advice — for education only.',
        inputSchema: RiskSchema,
        examples: {
            request: { profile: 'moderate' },
            response: {
                suggestions: ['Trim HDFCBANK toward 15–20% of portfolio value to reduce single-name risk.'],
                disclaimer: 'Educational allocation guidance only — not investment advice.',
            },
        },
    })
    @Widget(portfolioWidget('rebalance-tips'))
    async rebalanceSuggestion(args: z.infer<typeof RiskSchema>, ctx: ExecutionContext) {
        const portfolio = resolvePortfolio(args, this.portfolioService);
        const metrics = this.portfolioService.computeMetrics(portfolio);
        const risk = this.riskService.evaluate(metrics, portfolio.risk_profile);
        const result = this.rebalanceService.suggest(metrics, risk);

        ctx.logger.info('Generated rebalance suggestions', {
            investor: portfolio.investor_id,
            suggestions: result.suggestions.length,
        });

        return {
            investor_id: portfolio.investor_id,
            risk_profile: portfolio.risk_profile,
            risk_level: risk.risk_level,
            ...result,
        };
    }

    /** 6. regulatory_alerts */
    @Tool({
        name: 'regulatory_alerts',
        description:
            'Surface curated regulatory and policy updates (SEBI / RBI / Ministry of Finance) relevant to the investor\u2019s ' +
            'portfolio sectors and asset exposures. Each alert is annotated with why it applies to THIS portfolio.',
        inputSchema: RegulatorySchema,
        examples: {
            request: { profile: 'aggressive' },
            response: {
                alerts: [
                    {
                        title: 'SEBI tightens disclosure & ASM norms for smallcap and midcap stocks',
                        relevance: 'high',
                        affected_exposure: ['Smallcap', 'Consumer Tech'],
                        reason: 'Affects Smallcap, Consumer Tech — present in your portfolio.',
                    },
                ],
            },
        },
    })
    @Widget(portfolioWidget('regulatory-alerts'))
    async regulatoryAlerts(args: z.infer<typeof RegulatorySchema>, ctx: ExecutionContext) {
        let sectors = args.sectors ?? [];
        if (!sectors.length) {
            const p = this.portfolioService.getSamplePortfolio(args.profile ?? 'moderate');
            sectors = p ? Array.from(new Set(p.holdings.map((h) => h.sector))) : [];
        }
        if (!sectors.length) {
            const p = this.portfolioService.getSamplePortfolio('moderate')!;
            sectors = Array.from(new Set(p.holdings.map((h) => h.sector)));
        }

        const alerts = this.newsService.rankRegulations(sectors);
        ctx.logger.info('Mapped regulatory alerts', { sectors, matched: alerts.length });

        return {
            matched_against_sectors: sectors,
            total_returned: alerts.length,
            alerts: alerts.map((a) => ({
                id: a.id,
                title: a.title,
                source: a.source,
                effective_date: a.effective_date,
                affected_exposure: a.affected_exposure,
                relevance: a.relevance,
                reason: a.reason,
            })),
        };
    }
}
