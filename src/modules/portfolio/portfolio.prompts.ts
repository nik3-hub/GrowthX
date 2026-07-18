import { PromptDecorator as Prompt, ExecutionContext, Injectable } from '@nitrostack/core';
import { PortfolioService } from './portfolio.service.js';
import { RiskService } from './risk.service.js';
import { NewsService } from './news.service.js';

// PromptMessage / PromptArgumentValue aren't re-exported from the package root,
// so mirror their (stable) structural shapes locally.
type PromptArgumentValue = string | number | boolean | null;
interface PromptMessage {
    role: 'user' | 'assistant' | 'system';
    content: string;
}

/**
 * MCP Prompts — structured, parameterized prompt templates a client can list
 * and invoke. Each one returns ready-to-send user messages that pre-load the
 * relevant portfolio context, so the model doesn\u2019t have to re-derive it.
 */
@Injectable({ deps: [PortfolioService, RiskService, NewsService] })
export class PortfolioPrompts {
    constructor(
        private readonly portfolioService: PortfolioService,
        private readonly riskService: RiskService,
        private readonly newsService: NewsService,
    ) {}

    /** 1. Analyze an investor portfolio end-to-end. */
    @Prompt({
        name: 'analyze_investor_portfolio',
        description:
            'Produce a structured end-to-end analysis of a bundled sample investor\u2019s portfolio — summary, ' +
            'risk health, relevant news and regulatory exposure — and explain the key findings in plain language.',
        arguments: [
            { name: 'profile', description: 'Sample investor profile: moderate | aggressive | conservative', required: false },
        ],
    })
    async analyzePortfolio(args: Record<string, PromptArgumentValue>, _ctx: ExecutionContext): Promise<PromptMessage[]> {
        const profile = this.portfolioService.normalizeProfile(String(args.profile ?? 'moderate'));
        const portfolio = this.portfolioService.getSamplePortfolio(profile);
        if (!portfolio) {
            return [{ role: 'user', content: `Unknown profile "${profile}".` }];
        }

        const metrics = this.portfolioService.computeMetrics(portfolio);
        const totalValue = this.portfolioService.totalValue(metrics);
        const totalCost = this.portfolioService.totalCost(metrics);
        const sectors = Array.from(new Set(portfolio.holdings.map((h) => h.sector)));
        const symbols = portfolio.holdings.map((h) => h.symbol);
        const risk = this.riskService.evaluate(metrics, portfolio.risk_profile);
        const assetClass = this.portfolioService.assetClassAllocation(metrics);
        const news = this.newsService.rankNews(this.newsService.bundledNews(), symbols, sectors, 3);
        const regs = this.newsService.rankRegulations(sectors).slice(0, 3);
        const hasCrypto = (risk.asset_class_exposure.crypto ?? 0) > 0;

        const holdingLines = metrics
            .map((h) => `  • ${h.display_symbol ?? h.symbol} (${h.company_name}, ${h.asset_type}, ${h.sector}) — qty ${h.quantity}, weight ${h.weight.toFixed(1)}%, P/L ${h.unrealized_pl_pct.toFixed(1)}% [price: ${h.price_source}]`)
            .join('\n');

        const assetClassLines = assetClass
            .map((a) => `  • ${a.label}: ${a.percent}%`)
            .join('\n');

        const content =
            `Analyze this ${profile} investor\u2019s multi-asset portfolio and give me a clear, prioritized action brief. ` +
            `The portfolio spans equity, metals (gold/silver/SGB), crypto, and mutual funds.\n\n` +
            `## Holdings\n${holdingLines}\n\n` +
            `## Asset-class allocation\n${assetClassLines}\n\n` +
            `## Snapshot\n` +
            `- Total value: ₹${Math.round(totalValue).toLocaleString('en-IN')} (cost ₹${Math.round(totalCost).toLocaleString('en-IN')})\n` +
            `- Risk health score: ${risk.score}/100 (${risk.risk_level})\n` +
            `- Top risk flags: ${risk.risk_flags.map((f) => f.message).join('; ') || 'none'}\n` +
            (hasCrypto ? `- Crypto tax: gains taxed at flat 30% (Section 115BBH) + 1% TDS, no loss set-off.\n` : '') +
            `- Inflation hedge: metals at ${(risk.asset_class_exposure.metal ?? 0).toFixed(1)}% (recommended 5–15%).\n\n` +
            `## Most relevant news\n${news.map((n) => `- ${n.title} (${n.relevance}) — ${n.reason}`).join('\n') || '- none'}\n\n` +
            `## Relevant regulations\n${regs.map((r) => `- ${r.title} (${r.relevance}) — ${r.reason}`).join('\n') || '- none'}\n\n` +
            `Summarize the portfolio\u2019s health across all four asset classes, comment on inflation hedging via metals, ` +
            (hasCrypto ? `flag any crypto over-allocation and its tax treatment, ` : ``) +
            `list the 2–3 things the investor should watch, and concrete next steps. ` +
            `Add the disclaimer that this is educational and not investment advice.`;

        return [{ role: 'user', content }];
    }

    /** 2. Summarize today\u2019s market impact for held assets. */
    @Prompt({
        name: 'summarize_market_updates',
        description:
            'Summarize today\u2019s market developments that matter for a bundled investor\u2019s actual holdings — ' +
            'not generic market news. Returns a brief focused only on the held symbols and sectors.',
        arguments: [
            { name: 'profile', description: 'Sample investor profile: moderate | aggressive | conservative', required: false },
        ],
    })
    async summarizeMarket(args: Record<string, PromptArgumentValue>, _ctx: ExecutionContext): Promise<PromptMessage[]> {
        const profile = this.portfolioService.normalizeProfile(String(args.profile ?? 'moderate'));
        const portfolio = this.portfolioService.getSamplePortfolio(profile) ?? this.portfolioService.getSamplePortfolio('moderate')!;
        const symbols = portfolio.holdings.map((h) => h.symbol);
        const sectors = Array.from(new Set(portfolio.holdings.map((h) => h.sector)));
        const news = this.newsService.rankNews(this.newsService.bundledNews(), symbols, sectors, 5);

        const content =
            `For this ${profile} investor holding ${symbols.join(', ')} (sectors: ${sectors.join(', ')}), ` +
            `summarize the market developments below into a crisp morning brief. Group by sector, note sentiment, ` +
            `and call out anything that needs action today.\n\n` +
            news.map((n) => `- [${n.relevance}] ${n.title} — ${n.summary} (${n.reason})`).join('\n');

        return [{ role: 'user', content }];
    }

    /** 3. Cautious-investor action brief. */
    @Prompt({
        name: 'cautious_investor_brief',
        description:
            'Generate a conservative-leaning action brief for an investor — emphasize capital preservation, ' +
            'risk reduction, and what to de-risk in the current portfolio.',
        arguments: [
            { name: 'profile', description: 'Sample investor profile to review (default: moderate)', required: false },
        ],
    })
    async cautiousBrief(args: Record<string, PromptArgumentValue>, _ctx: ExecutionContext): Promise<PromptMessage[]> {
        const profile = this.portfolioService.normalizeProfile(String(args.profile ?? 'moderate'));
        const portfolio = this.portfolioService.getSamplePortfolio(profile) ?? this.portfolioService.getSamplePortfolio('moderate')!;
        const metrics = this.portfolioService.computeMetrics(portfolio);
        const risk = this.riskService.evaluate(metrics, portfolio.risk_profile);

        const content =
            `You are advising a cautious retail investor (their current profile is "${profile}", risk health ${risk.score}/100).\n` +
            `Write a brief that:\n` +
            `1. Flags the biggest concentration / mismatch risks in their portfolio.\n` +
            `2. Recommends concrete de-risking moves (trim single names, cap sectors, add defensive / debt exposure).\n` +
            `3. Keeps the tone conservative and educational.\n\n` +
            `Risk flags detected: ${risk.risk_flags.map((f) => f.message).join('; ') || 'none'}.\n` +
            `End with the disclaimer that this is educational guidance, not investment advice.`;

        return [{ role: 'user', content }];
    }
}
