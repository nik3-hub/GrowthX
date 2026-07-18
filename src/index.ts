/**
 * PortfolioPulse MCP Server
 *
 * A Nitrostack MCP server for unified retail investment intelligence:
 *   - aggregate / normalize holdings from multiple sources,
 *   - compute a unified portfolio snapshot (value, P/L, allocation),
 *   - filter market & regulatory news to what actually affects THIS portfolio,
 *   - run transparent rule-based risk checks and educational rebalancing.
 *
 * Exposes all three MCP primitives: tools, resources, and prompts.
 */

import 'dotenv/config';
import { McpApplicationFactory } from '@nitrostack/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
    const server = await McpApplicationFactory.create(AppModule);
    await server.start();
}

bootstrap().catch((error) => {
    console.error('❌ Failed to start PortfolioPulse MCP server:', error);
    process.exit(1);
});
