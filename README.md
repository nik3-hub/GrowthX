# PortfolioPulse MCP

> **Unified Retail Investment Intelligence — an MCP Server built on NitroStack**

A NitroStack-powered MCP server that unifies fragmented retail investor holdings,
analyzes portfolio health & concentration risk, and filters market & regulatory
news to surface **only what matters** to the investor's actual portfolio.

Unlike a generic finance chatbot, PortfolioPulse exposes **domain-specific MCP
tools, resources, and prompts** that return structured, actionable decision support.

---

## Features

### 🛠 Tools (6)
| Tool | Description |
|------|-------------|
| `load_sample_portfolio` | Load a bundled sample investor (moderate / aggressive / conservative) |
| `portfolio_summary` | Unified portfolio snapshot — value, P/L, sector allocation, concentration alerts |
| `relevant_news` | Fetch & rank financial news relevant to held securities + sectors |
| `risk_check` | Transparent rule-based risk scoring (0–100) with concentration/mismatch flags |
| `rebalance_suggestion` | Educational rebalancing guidance mapped from risk findings |
| `regulatory_alerts` | Curated SEBI / RBI / MoF updates matched to portfolio sector exposures |

### 📦 Resources (5 custom + 2 framework)
| URI | Description |
|-----|-------------|
| `resource://sample-portfolios/moderate-investor` | Full moderate sample portfolio data |
| `resource://sample-portfolios/aggressive-investor` | Full aggressive sample portfolio data |
| `resource://market/watchlist` | Symbols on the PortfolioPulse radar |
| `resource://regulations/sebi-rbi-snippets` | Curated regulatory knowledge pack |
| `resource://methodology/risk-rules` | Transparent risk scoring methodology & thresholds |

### 💬 Prompts (3)
| Prompt | Description |
|--------|-------------|
| `analyze_investor_portfolio` | End-to-end analysis: summary, risk, news, regulatory exposure |
| `summarize_market_updates` | Morning brief focused on held assets only |
| `cautious_investor_brief` | Conservative-leaning de-risking action brief |

---

## Quick Start

### Prerequisites
- Node.js 20+
- npm

### Install & Run

```bash
cd ZCodeProject
npm install
npm run build
npm start
```

The server boots in **stdio mode** by default (connects to any MCP client).

---

## Connecting to NitroStudio

NitroStudio is the official desktop client for testing NitroStack MCP servers.

### Step 1 — Start the Server

```bash
cd <your-project-directory>
npm start
```

> This starts the MCP server in **stdio mode**. Keep this terminal open.

### Step 2 — Open NitroStudio

Launch NitroStudio from:
- Desktop shortcut (`NitroStudio.lnk` on your desktop), OR
- The installed executable (download from [nitrostack.ai/studio](https://nitrostack.ai/studio))

### Step 3 — Add the MCP Server in NitroStudio

1. Open NitroStudio settings / server configuration.
2. Add a new **local MCP server** with these settings:

   | Field | Value |
   |-------|-------|
   | **Name** | `portfolio-pulse-mcp` |
   | **Transport** | `stdio` |
   | **Command** | `npx` |
   | **Arguments** | `["nitrostack-cli", "start"]` |
   | **Working Directory** | `<your-project-directory>` |

3. Save and **connect**.

> NitroStudio spawns the server process via stdio and talks MCP protocol.
> You should see **6 tools, 5+ resources, 3 prompts** appear in the UI.

### Step 4 — Test It

In NitroStudio's chat / tool panel, call tools in this sequence:

1. `load_sample_portfolio` → `{ "profile": "moderate" }`
2. `portfolio_summary` → `{ "profile": "moderate" }`
3. `relevant_news` → `{ "profile": "moderate" }`
4. `risk_check` → `{ "profile": "moderate" }`
5. `rebalance_suggestion` → `{ "profile": "moderate" }`
6. `regulatory_alerts` → `{ "profile": "moderate" }`

---

## Connecting from ZCode (this client)

ZCode can auto-connect to PortfolioPulse because the MCP server config has
already been written to two locations:

### User-level (available in all workspaces)
**`~/.zcode/cli/config.json`** — already contains:
```json
{
  "mcp": {
    "servers": {
      "portfolio-pulse-mcp": {
        "type": "stdio",
        "command": "npx",
        "args": ["nitrostack-cli", "start"],
        "cwd": "<your-project-directory>"
      }
    }
  }
}
```

### Workspace-level (this project only)
**`ZCodeProject/.zcode/config.json`** — same entry.

### To activate:
1. **Restart ZCode** (close and reopen the app).
2. Go to **Settings → MCP**.
3. You should see `portfolio-pulse-mcp` listed as **connected** with 6 tools.
4. If it shows `failed`, check:
   - `npx` is on your PATH (it should be — you already used it to install).
   - The `cwd` points to the project root with `node_modules`.

Once connected, the tools will appear as `mcp__portfolio-pulse-mcp__portfolio_summary`,
`mcp__portfolio-pulse-mcp__risk_check`, etc. in the tool list.

---

## Connecting from Claude Desktop

Add to your Claude Desktop `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "portfolio-pulse-mcp": {
      "command": "npx",
      "args": ["nitrostack-cli", "start"],
      "cwd": "<your-project-directory>"
    }
  }
}
```

---

## Connecting Any Generic MCP Client

The server speaks standard MCP over stdio. Connect it like any stdio MCP server:

```json
{
  "type": "stdio",
  "command": "npx",
  "args": ["nitrostack-cli", "start"],
  "cwd": "<your-project-directory>"
}
```

---

## Architecture

```
src/
├── index.ts                          # Bootstrap
├── app.module.ts                     # Root @McpApp module
└── modules/portfolio/
    ├── portfolio.module.ts           # Feature @Module (controllers + providers)
    ├── portfolio.types.ts            # Domain model (Holding, Portfolio, HoldingMetrics)
    │
    ├── portfolio.tools.ts            # 6 MCP @Tool methods
    ├── portfolio.resources.ts        # 5 MCP @Resource methods
    ├── portfolio.prompts.ts          # 3 MCP @Prompt methods
    │
    ├── portfolio.service.ts          # Portfolio analytics engine
    ├── risk.service.ts               # Rule-based risk scorer
    ├── news.service.ts               # News/regulation relevance engine
    ├── rebalance.service.ts          # Suggestion mapper
    │
    └── data/
        ├── portfolio.types.ts        # TypeScript interfaces
        ├── sample.portfolios.ts      # 3 bundled investors + static prices
        ├── risk.rules.ts             # Transparent risk thresholds
        ├── regulations.ts            # Curated SEBI/RBI/MoF pack
        └── news.ts                   # Curated financial news feed + watchlist
```

---

## Demo Flow (for Judges)

1. **Load portfolio** → `load_sample_portfolio(profile="moderate")`
2. **See unified summary** → `portfolio_summary` — total value ₹1.17L, P/L +10.3%, sector split
3. **Get only relevant news** → `relevant_news` — HDFC Bank Q1 beat, IT headwinds (skips unrelated)
4. **Check risk health** → `risk_check(aggressive)` → score 68/100, 3 flags (concentration)
5. **Get rebalance guidance** → `rebalance_suggestion` — trim, diversify, disclaimer
6. **View regulatory alerts** → `regulatory_alerts` — SEBI smallcap norms matched to portfolio

---

## External APIs (Optional)

PortfolioPulse ships with rich bundled data and runs **fully offline**.

To layer on live data, set environment variables before starting:

```env
# Market prices
FINNHUB_API_KEY=your_key
# or ALPHA_VANTAGE_API_KEY=your_key

# Financial news
NEWSAPI_KEY=your_key
# or GNEWS_API_KEY=your_key
```

---

## Tech Stack

- **NitroStack SDK** (`@nitrostack/core` + `@nitrostack/cli`) — MCP framework
- **TypeScript** — strict mode, decorators
- **Zod** — tool input schema validation
- **Node.js** 20+

---

## License

MIT
