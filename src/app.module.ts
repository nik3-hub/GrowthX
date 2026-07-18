import { McpApp, Module, ConfigModule } from '@nitrostack/core';
import { PortfolioModule } from './modules/portfolio/portfolio.module.js';

/**
 * Root Application Module — PortfolioPulse MCP.
 *
 * A Nitrostack MCP server that unifies a retail investor's holdings, analyzes
 * exposure & concentration, surfaces only the market/regulatory news that
 * matters to their portfolio, and returns actionable, educational insights.
 */
@McpApp({
    module: AppModule,
    server: {
        name: 'portfolio-pulse-mcp',
        version: '1.0.0',
    },
    logging: {
        level: 'info',
    },
})
@Module({
    name: 'portfolio-pulse',
    description: 'Unified retail investment intelligence MCP server',
    imports: [ConfigModule.forRoot(), PortfolioModule],
})
export class AppModule {}
