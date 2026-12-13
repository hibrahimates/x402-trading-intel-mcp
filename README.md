# x402-trading-intel-mcp

An [MCP](https://modelcontextprotocol.io) server that exposes the Trading Intel HTTP API as two tools. The API is paid per request with [x402](https://x402.org), so there are no API keys or accounts; the server signs a USDC payment from a wallet you provide.

## Tools

| Tool | Input | Returns |
| --- | --- | --- |
| `check_token_safety` | `chain` (`base`, `solana`, `ethereum`, `arbitrum`), `address` | Market data (liquidity, volume, price) and GoPlus / RugCheck contract findings, reduced to a 0-100 score, a `SAFE` / `CAUTION` / `DANGER` verdict and a list of flags. |
| `get_perp_funding_arb` | `symbol?`, `limit?`, `minVenues?`, `minOiUsd?` | Perpetual funding rates from Hyperliquid, Binance, Bybit, OKX, Bitget, Gate and KuCoin, normalized to 8h percent and APR, with ranked cross-venue spreads. |

The score is a rule-based heuristic and can miss risks. The output is informational and not financial advice.

## Payment

- Price: 0.005 USDC per call, for both tools.
- Network: Base mainnet (`eip155:8453`), x402 v2, `exact` scheme.
- Recipient: `0x45f2538a8ea875b8dd3687f45c6277cabd696eae`.
- Invalid requests are rejected with HTTP 400 before any payment is requested.

`X402_PRIVATE_KEY` should belong to a dedicated wallet that holds only a small USDC balance. The facilitator pays gas, so no ETH is needed. `X402_MAX_ATOMIC` caps each payment (default `10000`, i.e. 0.01 USDC), and any payment requirement on another network or above the cap is refused. Without a key, the tools return a "payment required" error.

## Install

Requires Node.js 20 or later.

```sh
git clone https://github.com/hibrahimates/x402-trading-intel-mcp.git
cd x402-trading-intel-mcp
npm install
npm run build
```

## Configure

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

Free discovery endpoints:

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

## License

MIT
