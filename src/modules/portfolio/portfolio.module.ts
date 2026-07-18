import { Module } from '@nitrostack/core';
import { PortfolioService } from './portfolio.service.js';
import { RiskService } from './risk.service.js';
import { NewsService } from './news.service.js';
import { RebalanceService } from './rebalance.service.js';
import { PriceService } from './services/price.service.js';
import { PortfolioTools } from './portfolio.tools.js';
import { PortfolioResources } from './portfolio.resources.js';
import { PortfolioPrompts } from './portfolio.prompts.js';

/**
 * PortfolioPulse feature module.
 *
 * Registers all services (price adapter, analytics, risk, news relevance,
 * rebalance) as providers and the three MCP-primitive controllers (tools,
 * resources, prompts) that the Nitrostack runtime auto-discovers.
 */
@Module({
    name: 'portfolio',
    description: 'Unified multi-asset retail investment intelligence (equity, metals, crypto, MF)',
    controllers: [PortfolioTools, PortfolioResources, PortfolioPrompts],
    providers: [PriceService, PortfolioService, RiskService, NewsService, RebalanceService],
})
export class PortfolioModule {}
