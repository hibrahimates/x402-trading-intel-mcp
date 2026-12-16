<p align="center"><img src="assets/logo.png" alt="Trading Intel x402 logo" width="128"></p>

# x402-trading-intel-mcp
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-hibrahimates-x402-trading-intel-mcp-bd3a9564/badge.svg)](https://www.tensorblock.co/mcp/servers/github-hibrahimates-x402-trading-intel-mcp-bd3a9564)


An [MCP](https://modelcontextprotocol.io) server that exposes the Trading Intel HTTP API as eight tools. The API is paid per request with [x402](https://x402.org), so there are no API keys or accounts; the server signs a USDC payment from a wallet you provide.

## Quickstart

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

3. Ask the assistant something like "Check whether this token on Base looks safe" or "Show the top perp funding spreads right now".

## Try it free

You can try the token safety check without a wallet or payment.

**HTTP.** The trial route takes the same `chain` and `address` as the paid route. It returns the score, the verdict and up to three top flags, and allows 3 calls per IP address per day:

```sh
curl "https://x402-trading-intel.ibrahimates146.workers.dev/v1/trial/token-safety?chain=base&address=0x940181a94A35A4569E4529A3CDfB74e38FD98631"
```

```json
{
  "chain": "base",
  "address": "0x940181a94A35A4569E4529A3CDfB74e38FD98631",
  "token": { "name": "Aerodrome", "symbol": "AERO" },
  "score": 97,
  "verdict": "SAFE",
  "topFlags": ["Supply is mintable"],
  "trial": { "callsUsedToday": 1, "limitPerIpPerDay": 3 }
}
```

When the daily limit is reached the route returns `429` with a pointer to the paid route. The paid `/v1/token-safety` route returns the full report (all flags and warnings, market data, per-source status) for 0.005 USDC per call, and is the one the MCP server uses. The trial route is not an x402 resource and is not part of the MCP tools.

**Telegram.** In [@trading_intel_radar_bot](https://t.me/trading_intel_radar_bot), send `/check <address> [chain]` (for example `/check 0x940181a94A35A4569E4529A3CDfB74e38FD98631`), or paste a token address. The bot replies with the verdict, score and top flags. The free plan allows 5 checks per user per day.

## Tools

| Tool | Input | Returns |
| --- | --- | --- |
| `check_token_safety` | `chain` (`base`, `ethereum`, `bsc`, `arbitrum`, `polygon`, `avalanche`, `optimism`, `solana`), `address` | Market data (liquidity, volume, price) and GoPlus / honeypot.is / RugCheck findings, reduced to a 0-100 score, a `SAFE` / `CAUTION` / `DANGER` verdict and a list of flags. |
| `get_perp_funding_arb` | `symbol?`, `limit?`, `minVenues?`, `minOiUsd?` | Perpetual funding rates from Hyperliquid, OKX, Bybit, dYdX v4 and Aster, normalized to 8h percent and APR, with ranked cross-venue spreads. |
| `scan_new_pools` | `chain?` (`base`, `ethereum`, `bsc`, `arbitrum`, `solana`), `limit?`, `minLiquidityUsd?`, `sort?` | Recently created DEX pools with liquidity, price, FDV, recent buys and sells, honeypot and contract checks, a 0-100 score and a `SAFE` / `CAUTION` / `HIGH_RISK` verdict. |
| `get_spot_perp_basis_arb` | `symbol?`, `limit?`, `minOiUsd?`, `minSpotVolUsd?`, `includeReverse?` | Spot (Bybit, OKX) versus perpetual and dated-futures basis, funding APR and expected carry APR, ranked. |
| `get_crypto_news` | `coin`, `q`, `hours`, `limit` (all optional) | Latest headlines from six crypto outlets, de-duplicated, with detected coins and a headline sentiment score. |
| `get_prediction_markets` | `q`, `sort` (`volume`, `movers`, `liquidity`, `ending`), `limit`, `minVolume24h` | Polymarket markets with implied probabilities, 24h and 7d change, bid/ask, volume, liquidity and end date. |
| `get_weather` | `city` or `lat`/`lon`, `days`, `units` | Current weather, hourly next 24 hours, daily forecast up to 16 days and current AQI. |
| `get_air_quality` | `city` or `lat`/`lon`, `hours` | US and European AQI, pollutants, pollen (Europe) and hourly AQI forecast. |

The score is a rule-based heuristic and can miss risks. The output is informational and not financial advice.

## Payment

- Price: 0.005 USDC per call for `check_token_safety` and `get_perp_funding_arb`; 0.01 USDC per call for `scan_new_pools` and `get_spot_perp_basis_arb`; 0.002 USDC for `get_crypto_news`, `get_weather` and `get_air_quality`; 0.005 USDC for `get_prediction_markets`.
- Network: Base mainnet (`eip155:8453`), x402 v2, `exact` scheme.
- Recipient: `0x45f2538a8ea875b8dd3687f45c6277cabd696eae`.
- Invalid requests are rejected with HTTP 400 before any payment is requested.

`X402_PRIVATE_KEY` should belong to a dedicated wallet that holds only a small USDC balance. The facilitator pays gas, so no ETH is needed. `X402_MAX_ATOMIC` caps each payment (default `10000`, i.e. 0.01 USDC), and any payment requirement on another network or above the cap is refused. Without a key, the tools return a "payment required" error.

## Install from source

Requires Node.js 20 or later. This is only needed if you want to modify the server; the Quickstart above does not require it.

```sh
git clone https://github.com/hibrahimates/x402-trading-intel-mcp.git
cd x402-trading-intel-mcp
npm install
npm run build
```

## Configure from a local build

Claude Desktop (`claude_desktop_config.json`) or Cursor (`.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "trading-intel": {
      "command": "node",
      "args": ["/absolute/path/to/x402-trading-intel-mcp/dist/index.js"],
      "env": {
        "X402_PRIVATE_KEY": "0x..."
      }
    }
  }
}
```

| Variable | Required | Default |
| --- | --- | --- |
| `X402_PRIVATE_KEY` | yes | none |
| `X402_API_BASE_URL` | no | `https://x402-trading-intel.ibrahimates146.workers.dev` |
| `X402_MAX_ATOMIC` | no | `10000` |

## API

The server is a thin client over a public HTTP API, which can also be called directly with any x402 client such as `@x402/fetch`.

- Base URL: https://x402-trading-intel.ibrahimates146.workers.dev
- `GET /v1/token-safety?chain=<chain>&address=<address>`
- `GET /v1/perp-funding?symbol=<optional>&limit=<default 15>`
- `GET /v1/new-pools?chain=<default base>&limit=<default 10>`
- `GET /v1/basis-arb?symbol=<optional>&limit=<default 15>`

Free discovery endpoints:

- [`/v1/trial/token-safety`](https://x402-trading-intel.ibrahimates146.workers.dev/v1/trial/token-safety?chain=base&address=0x940181a94A35A4569E4529A3CDfB74e38FD98631) (rate-limited trial, see Try it free)
- [`/openapi.json`](https://x402-trading-intel.ibrahimates146.workers.dev/openapi.json)
- [`/llms.txt`](https://x402-trading-intel.ibrahimates146.workers.dev/llms.txt)
- [`/.well-known/x402.json`](https://x402-trading-intel.ibrahimates146.workers.dev/.well-known/x402.json)
- [`/health`](https://x402-trading-intel.ibrahimates146.workers.dev/health)

An unpaid request returns `402` with a `PAYMENT-REQUIRED` header describing the price and recipient:

```sh
curl -i "https://x402-trading-intel.ibrahimates146.workers.dev/v1/perp-funding?symbol=BTC&limit=1"
```

## Development

```sh
npm run typecheck
npm run dev
```

## Listings

MCP Registry name: `io.github.hibrahimates/x402-trading-intel-mcp`

### Glama

This server is listed on Glama: [hibrahimates/x402-trading-intel-mcp](https://glama.ai/mcp/servers/hibrahimates/x402-trading-intel-mcp).

[![hibrahimates/x402-trading-intel-mcp MCP server](https://glama.ai/mcp/servers/hibrahimates/x402-trading-intel-mcp/badges/score.svg)](https://glama.ai/mcp/servers/hibrahimates/x402-trading-intel-mcp)

The listing shows the server's tools and its quality score. You can also try the server online with [MCP Inspector](https://glama.ai/mcp/inspector).

## License

MIT
