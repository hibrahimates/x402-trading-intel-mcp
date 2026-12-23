<p align="center"><img src="assets/logo.png" alt="Trading Intel x402 logo" width="128"></p>

# x402-trading-intel-mcp

Market intelligence and public data for AI agents, available three ways:

1. **Hosted Remote MCP server** at `https://x402-trading-intel.ibrahimates146.workers.dev/mcp` with 22 tools. No installation is required. Each IP address gets 5 free tool calls per day, and a prepaid API key covers larger volumes.
2. **HTTP API** at `https://x402-trading-intel.ibrahimates146.workers.dev` with 22 endpoints, paid per call with [x402](https://x402.org) (USDC on Base) or with a prepaid API key.
3. **Local stdio MCP server** from this repository, which calls eight of the paid endpoints and signs x402 payments from a wallet you provide.

## Hosted Remote MCP Server (no local setup)

Connect Cursor, Claude, Windsurf, or any client that supports remote MCP servers over HTTP directly to the hosted endpoint.

- Endpoint: `https://x402-trading-intel.ibrahimates146.workers.dev/mcp`
- Transport: JSON-RPC 2.0 over HTTP POST (`initialize`, `tools/list`, `tools/call`)
- Tools: 22 (listed below)
- Free tier: 5 tool calls per day per IP address, no key required.
- Prepaid API keys: send `Authorization: Bearer pdt_...` or `X-API-Key: pdt_...`. Keys are sold at [Public Data Tools Store](https://public-data-tools-store.ibrahimates146.workers.dev).

Cursor (`.cursor/mcp.json`) and other clients that accept a remote `url`:

```json
{
  "mcpServers": {
    "public-data-tools": {
      "url": "https://x402-trading-intel.ibrahimates146.workers.dev/mcp"
    }
  }
}
```

With a prepaid key:

```json
{
  "mcpServers": {
    "public-data-tools": {
      "url": "https://x402-trading-intel.ibrahimates146.workers.dev/mcp",
      "headers": {
        "Authorization": "Bearer pdt_YOUR_PREPAID_KEY"
      }
    }
  }
}
```

Claude Desktop connects to remote servers through the [`mcp-remote`](https://www.npmjs.com/package/mcp-remote) bridge (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "public-data-tools": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://x402-trading-intel.ibrahimates146.workers.dev/mcp",
        "--header",
        "Authorization: Bearer pdt_YOUR_PREPAID_KEY"
      ]
    }
  }
}
```

Omit the `--header` arguments to use the free daily tier. Claude Desktop also has a Connectors screen where a remote MCP URL can be added directly.

Plain HTTP check:

```sh
curl -X POST https://x402-trading-intel.ibrahimates146.workers.dev/mcp \
  -H "content-type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

## Prepaid API Keys, Datasets, and Free Tools

[Public Data Tools Store](https://public-data-tools-store.ibrahimates146.workers.dev) hosts a 55-product catalog with direct USDC/USDT payment on Base, Arbitrum, Polygon, Optimism, BNB Chain, and Ethereum. Keys and downloads are delivered after on-chain confirmation with no card, subscription, or bank account required.

- **7 Prepaid API Key + Hosted MCP Plans ($29–$99):** Starter (25,000 calls), Pro (75,000 calls), Team (250,000 calls) for Trading Intel; Starter, Growth, and Agency plans for Pro Audit & Enrichment; plus an **All-Access API Key ($99)** covering 100,000 credits across both hosted MCP servers and all REST endpoints.
- **37 Live CSV + JSON Datasets ($19–$59, 14,000+ rows total):** Structured snapshots with free 5-row previews across crypto & DeFi (TVL, stablecoins, protocol revenue, hacks, perp funding, RWA, L1/L2 benchmarks), AI & MCP ecosystems (Hugging Face models, AI agents, arXiv AI papers), cybersecurity (CISA KEV critical vulnerabilities), tech hiring (Greenhouse, Ashby, Lever, remote engineering), and Steam/app reviews.
- **5 Instant CSV Unlocks ($2 each):** Full, freshly generated CSV downloads of the data behind the free lookup tools (DeFi TVL, ATS jobs, Steam reviews, HN hiring, domain security), bought with one wallet payment.
- **Complete 37-Dataset Vault ($99):** Single-payment bundle unlocking all 37 CSV + JSON datasets.
- **5 Developer Script Packs ($6–$9):** Standalone Python and Node.js exporters for public data sources.
- **5 Free Keyless Lookup Tools:**
  - [Domain Security Check](https://public-data-tools-store.ibrahimates146.workers.dev/free/domain-security-check)
  - [DeFi TVL Lookup](https://public-data-tools-store.ibrahimates146.workers.dev/free/defi-tvl-lookup)
  - [Steam Reviews Lookup](https://public-data-tools-store.ibrahimates146.workers.dev/free/steam-reviews-lookup)
  - [ATS Jobs Lookup](https://public-data-tools-store.ibrahimates146.workers.dev/free/ats-jobs-lookup)
  - [HN Hiring Search](https://public-data-tools-store.ibrahimates146.workers.dev/free/hn-hiring-search)

Full machine-readable catalog: [catalog.json](https://public-data-tools-store.ibrahimates146.workers.dev/catalog.json) | Showcase index: [hibrahimates/public-data-tools-catalog](https://github.com/hibrahimates/public-data-tools-catalog)

## API Endpoints (22)

All endpoints are `GET` requests. The x402 price is charged per call in USDC on Base; a prepaid key can be used instead.

### Market, weather and news (8)

| Endpoint | x402 price | MCP tool | Returns |
| --- | --- | --- | --- |
| `/v1/token-safety` | 0.005 USDC | `token_safety` | Token safety, honeypot, and rug pull check on Base, Ethereum, BSC, Arbitrum, Polygon, Avalanche, Optimism, and Solana, with a 0-100 score, verdict, and flags. |
| `/v1/perp-funding` | 0.005 USDC | `perp_funding` | Perpetual funding rates from Hyperliquid, OKX, Bybit, dYdX v4, and Aster, with ranked cross-venue spreads. |
| `/v1/new-pools` | 0.01 USDC | `new_pools` | Recently created DEX pools with liquidity, activity, honeypot and contract checks, score, and verdict. |
| `/v1/basis-arb` | 0.01 USDC | `basis_arb` | Spot versus perpetual basis, funding APR, and expected carry APR, ranked. |
| `/v1/weather` | 0.002 USDC | `weather` | Current weather, hourly forecast for 24 hours, and daily forecast up to 16 days. |
| `/v1/air-quality` | 0.002 USDC | `air_quality` | US and European AQI, pollutants, pollen (Europe), and hourly AQI forecast. |
| `/v1/prediction-markets` | 0.005 USDC | `prediction_markets` | Polymarket odds, price changes, volume, liquidity, and end dates. |
| `/v1/crypto-news` | 0.002 USDC | `crypto_news` | Headlines from six crypto outlets, de-duplicated, with coin tags and headline sentiment. |

### Public data (14)

| Endpoint | x402 price | MCP tool | Returns |
| --- | --- | --- | --- |
| `/v1/steam-reviews` | 0.005 USDC | `steam_reviews` | Public Steam game reviews and summary statistics. |
| `/v1/hacker-news` | 0.002 USDC | `hacker_news` | Hacker News search, front-page lists, items and comments, and Who is Hiring posts. |
| `/v1/ats-jobs` | 0.005 USDC | `ats_jobs` | Open job listings from public Greenhouse, Lever, and Ashby career boards. |
| `/v1/substack-posts` | 0.005 USDC | `substack_posts` | Post archives of public Substack publications, with search. |
| `/v1/appstore-reviews` | 0.005 USDC | `appstore_reviews` | Public Apple App Store customer reviews. |
| `/v1/google-play-reviews` | 0.005 USDC | `google_play_reviews` | Public Google Play user reviews. |
| `/v1/google-news` | 0.002 USDC | `google_news` | Google News headlines by keyword, topic, or top stories. |
| `/v1/telegram-channel` | 0.005 USDC | `telegram_channel` | Posts from public Telegram channels, with keyword and date filters. |
| `/v1/tech-stack` | 0.002 USDC | `tech_stack` | Technologies used by a public website (CMS, ecommerce, frameworks, CDN and hosting, analytics), plus security headers and SEO metadata such as title, description, canonical, Open Graph tags and JSON-LD types. |
| `/v1/bluesky` | 0.002 USDC | `bluesky_posts` | Public Bluesky profile with recent posts by handle, or public post search by keywords. |
| `/v1/sitemap` | 0.002 USDC | `sitemap_urls` | Page URLs listed in a public website's sitemap, found through robots.txt or /sitemap.xml, with lastmod, changefreq and priority. |
| `/v1/youtube-channel-videos` | 0.002 USDC | `youtube_channel_videos` | Latest videos, shorts, or live streams on a public YouTube channel tab (by handle, channel ID, or URL), with channel subscriber and video counts and each video's title, URL, views, publish time, and duration. |
| `/v1/remote-jobs` | 0.002 USDC | `remote_jobs` | Public remote job postings from Remote OK, Himalayas, and Jobicy in one de-duplicated list, filterable by keyword, location, company, source, and date. |
| `/v1/google-trends-trending` | 0.002 USDC | `google_trends_trending` | Searches trending on Google right now in a country, with approximate traffic, start time, and related news. |

Review data excludes reviewer identities, and email addresses and phone numbers in text are masked.

Example with a prepaid key:

```sh
curl "https://x402-trading-intel.ibrahimates146.workers.dev/v1/hacker-news?mode=search&q=mcp" \
  -H "Authorization: Bearer pdt_YOUR_PREPAID_KEY"
```

An unpaid request without a key returns `402` with a `PAYMENT-REQUIRED` header describing the price and recipient:

```sh
curl -i "https://x402-trading-intel.ibrahimates146.workers.dev/v1/perp-funding?symbol=BTC&limit=1"
```

Free discovery endpoints:

- [`/openapi.json`](https://x402-trading-intel.ibrahimates146.workers.dev/openapi.json)
- [`/llms.txt`](https://x402-trading-intel.ibrahimates146.workers.dev/llms.txt)
- [`/.well-known/x402`](https://x402-trading-intel.ibrahimates146.workers.dev/.well-known/x402)
- [`/health`](https://x402-trading-intel.ibrahimates146.workers.dev/health)

Payment details for x402 calls:

- Network: Base mainnet (`eip155:8453`), x402 v2, `exact` scheme.
- Recipient: `0x45f2538a8ea875b8dd3687f45c6277cabd696eae`.
- Invalid requests are rejected with HTTP 400 before any payment is requested.

## Companion Service: Pro Audit & Enrichment x402

[Pro Audit & Enrichment x402](https://x402-pro-audit.ibrahimates146.workers.dev) is a separate pay-per-call service for higher-value security and enrichment reports (0.25 to 0.50 USDC per call, Base mainnet).

| Endpoint | Price | Returns |
| --- | --- | --- |
| `/v1/audit/domain-security?domain=` | 0.50 USDC | Website and email security posture audit: DNSSEC, CAA, SPF, DMARC, HTTPS redirect, HSTS and other security headers, and read-only exposure checks, with a 0-100 score, grade, findings, and remediation list. |
| `/v1/audit/token-deep?chain=&address=` | 0.50 USDC | Multi-source EVM token and contract audit combining GoPlus, honeypot.is sell simulation, DexScreener market data, and Sourcify source verification. |
| `/v1/enrich/company?domain=` | 0.25 USDC | Company profile from a domain: email provider, technology stack, social links, key pages, GitHub organization statistics, and Hacker News mentions. |
| `/v1/audit/x402-endpoint?url=` | 0.25 USDC | Compliance check of an x402 endpoint: live 402 challenge, Bazaar discovery metadata, CORS, and discovery files. |

Discovery: [`/.well-known/x402`](https://x402-pro-audit.ibrahimates146.workers.dev/.well-known/x402), [`/openapi.json`](https://x402-pro-audit.ibrahimates146.workers.dev/openapi.json), [`/llms.txt`](https://x402-pro-audit.ibrahimates146.workers.dev/llms.txt).

## Try the Token Safety Check Free

**HTTP.** The trial route takes the same `chain` and `address` as the paid route. It returns the score, the verdict and up to three top flags, and allows 3 calls per IP address per day:

```sh
curl "https://x402-trading-intel.ibrahimates146.workers.dev/v1/trial/token-safety?chain=base&address=0x940181a94A35A4569E4529A3CDfB74e38FD98631"
```

When the daily limit is reached the route returns `429` with a pointer to the paid route.

**Telegram.** In [@trading_intel_radar_bot](https://t.me/trading_intel_radar_bot), send `/check <address> [chain]`, or paste a token address. The bot replies with the verdict, score and top flags. The free plan allows 5 checks per user per day.

## Local stdio MCP Server (this repository)

This repository contains a local MCP server that exposes eight of the API endpoints as tools and pays per request with x402. It needs a wallet with USDC on Base. If you do not want to manage a wallet, use the Hosted Remote MCP server above.

### Quickstart

1. Create a dedicated wallet and fund it with a small amount of USDC on Base (a few cents covers many calls). No ETH is needed; the facilitator pays gas.
2. Add the server to your MCP client. The server runs straight from GitHub with Node.js 20 or later:

```json
{
  "mcpServers": {
    "trading-intel": {
      "command": "npx",
      "args": ["-y", "github:hibrahimates/x402-trading-intel-mcp"],
      "env": {
        "X402_PRIVATE_KEY": "0x..."
      }
    }
  }
}
```

This works in Claude Desktop (`claude_desktop_config.json`), Cursor (`.cursor/mcp.json`) and other clients that read the same `mcpServers` format. Claude Desktop users can instead install the `.mcpb` bundle from the [latest release](https://github.com/hibrahimates/x402-trading-intel-mcp/releases/latest).

### Tools

| Tool | Input | Returns |
| --- | --- | --- |
| `check_token_safety` | `chain`, `address` | Market data and GoPlus / honeypot.is / RugCheck findings, reduced to a 0-100 score, a `SAFE` / `CAUTION` / `DANGER` verdict and a list of flags. |
| `get_perp_funding_arb` | `symbol?`, `limit?`, `minVenues?`, `minOiUsd?` | Perpetual funding rates normalized to 8h percent and APR, with ranked cross-venue spreads. |
| `scan_new_pools` | `chain?`, `limit?`, `minLiquidityUsd?`, `sort?` | Recently created DEX pools with risk checks, a 0-100 score and a verdict. |
| `get_spot_perp_basis_arb` | `symbol?`, `limit?`, `minOiUsd?`, `minSpotVolUsd?`, `includeReverse?` | Spot versus perpetual and dated-futures basis, funding APR and expected carry APR, ranked. |
| `get_crypto_news` | `coin?`, `q?`, `hours?`, `limit?` | Latest crypto headlines, de-duplicated, with detected coins and a headline sentiment score. |
| `get_prediction_markets` | `q?`, `sort?`, `limit?`, `minVolume24h?` | Polymarket markets with implied probabilities, price changes, volume, liquidity and end date. |
| `get_weather` | `city?` or `lat?`/`lon?`, `days?`, `units?` | Current weather, hourly and daily forecast, and current AQI. |
| `get_air_quality` | `city?` or `lat?`/`lon?`, `hours?` | US and European AQI, pollutants, pollen and hourly AQI forecast. |

### Payment

- Price: 0.005 USDC per call for `check_token_safety` and `get_perp_funding_arb`; 0.01 USDC per call for `scan_new_pools` and `get_spot_perp_basis_arb`; 0.002 USDC for `get_crypto_news`, `get_weather` and `get_air_quality`; 0.005 USDC for `get_prediction_markets`.
- `X402_PRIVATE_KEY` should belong to a dedicated wallet that holds only a small USDC balance. `X402_MAX_ATOMIC` caps each payment (default `10000`, i.e. 0.01 USDC), and any payment requirement on another network or above the cap is refused. Without a key, the tools return a "payment required" error.
- `X402_API_BASE_URL` optionally overrides the API base URL.

### Install from source

Requires Node.js 20 or later. This is only needed if you want to modify the server.

```sh
git clone https://github.com/hibrahimates/x402-trading-intel-mcp.git
cd x402-trading-intel-mcp
npm install
npm run build
```

Then point your client at `dist/index.js` with `node`, passing `X402_PRIVATE_KEY` in `env`.

```sh
npm run typecheck
npm run dev
```

## Disclaimer

Scores and verdicts are rule-based heuristics and can miss risks. All output is informational and is not financial, security, or investment advice.

## Listings

### Glama

The local server is listed on Glama: [hibrahimates/x402-trading-intel-mcp](https://glama.ai/mcp/servers/hibrahimates/x402-trading-intel-mcp).

[![hibrahimates/x402-trading-intel-mcp MCP server](https://glama.ai/mcp/servers/hibrahimates/x402-trading-intel-mcp/badges/score.svg)](https://glama.ai/mcp/servers/hibrahimates/x402-trading-intel-mcp)

## License

MIT
