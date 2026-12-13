#!/usr/bin/env node
/**
 * MCP (stdio) server for the Trading Intel x402 API.
 *
 * Each tool call is paid for with x402 (USDC on Base mainnet) from the wallet
 * in X402_PRIVATE_KEY.
 *
 * Environment:
 *   X402_PRIVATE_KEY    0x-prefixed key of a dedicated, low-balance buyer wallet
 *   X402_API_BASE_URL   optional, defaults to the public deployment
 *   X402_MAX_ATOMIC     optional per-call cap in USDC base units (default 10000 = 0.01 USDC)
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { wrapFetchWithPaymentFromConfig, decodePaymentResponseHeader } from "@x402/fetch";
import { ExactEvmScheme } from "@x402/evm/exact/client";
import { privateKeyToAccount } from "viem/accounts";

const DEFAULT_BASE_URL = "https://x402-trading-intel.ibrahimates146.workers.dev";
const BASE_NETWORK = "eip155:8453";

const baseUrl = (process.env.X402_API_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/$/, "");
const privateKey = process.env.X402_PRIVATE_KEY as `0x${string}` | undefined;
const maxAtomic = BigInt(process.env.X402_MAX_ATOMIC ?? "10000");

const payingFetch = privateKey
  ? wrapFetchWithPaymentFromConfig(fetch, {
      schemes: [{ network: BASE_NETWORK, client: new ExactEvmScheme(privateKeyToAccount(privateKey)) }],
      // Accept only Base mainnet requirements at or below the configured cap.
      policies: [
        (_version, requirements) =>
          requirements.filter((r) => r.network === BASE_NETWORK && BigInt(r.amount) <= maxAtomic),
      ],
    })
  : null;

type ToolResult = { isError?: boolean; content: { type: "text"; text: string }[] };

const text = (value: string, isError = false): ToolResult => ({
  ...(isError ? { isError } : {}),
  content: [{ type: "text", text: value }],
});

async function callApi(path: string, params: Record<string, string | number | undefined>): Promise<ToolResult> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }

  const response = await (payingFetch ?? fetch)(`${baseUrl}${path}?${query}`, {
    headers: { accept: "application/json" },
  });
  const body = await response.text();

  if (response.status === 402) {
    return text(
      privateKey
        ? "Payment was not accepted. Check the buyer wallet's USDC balance on Base."
        : "Payment required. Set X402_PRIVATE_KEY to a wallet holding USDC on Base.",
      true,
    );
  }
  if (!response.ok) return text(`HTTP ${response.status}: ${body.slice(0, 500)}`, true);

  let receipt = "";
  const header = response.headers.get("PAYMENT-RESPONSE");
  if (header) {
    try {
      const { transaction } = decodePaymentResponseHeader(header) as { transaction?: string };
      if (transaction) receipt = `\n\nPaid via x402, tx ${transaction}`;
    } catch {
      // A malformed receipt header does not affect the data.
    }
  }
  return text(body + receipt);
}

const server = new McpServer({ name: "x402-trading-intel", version: "0.1.0" });

server.registerTool(
  "check_token_safety",
  {
    description:
      "Pre-trade token risk check on Base, Solana, Ethereum or Arbitrum. Combines market data (liquidity, volume, price) with GoPlus and RugCheck contract scans into a 0-100 score, a SAFE/CAUTION/DANGER verdict and a list of flags. Costs 0.005 USDC per call.",
    inputSchema: {
      chain: z.enum(["base", "solana", "ethereum", "arbitrum"]).describe("Chain the token is on"),
      address: z.string().describe("Token contract address (0x...) or Solana mint"),
    },
  },
  async ({ chain, address }) => callApi("/v1/token-safety", { chain, address }),
);

server.registerTool(
  "get_perp_funding_arb",
  {
    description:
      "Perpetual funding rates from Hyperliquid, Binance, Bybit, OKX, Bitget, Gate and KuCoin, normalized to 8h percent and APR, with ranked cross-venue funding spreads. Omit symbol to get the top-ranked opportunities. Costs 0.005 USDC per call.",
    inputSchema: {
      symbol: z.string().optional().describe("Comma-separated base assets, e.g. BTC,ETH,SOL"),
      limit: z.number().int().min(1).max(100).optional().describe("Number of ranked results (default 15)"),
      minVenues: z.number().int().min(2).max(7).optional().describe("Minimum venues listing the asset (default 3)"),
      minOiUsd: z.number().min(0).optional().describe("Ignore venue markets below this open interest in USD (default 100000)"),
    },
  },
  async ({ symbol, limit, minVenues, minOiUsd }) =>
    callApi("/v1/perp-funding", { symbol, limit, minVenues, minOiUsd }),
);

await server.connect(new StdioServerTransport());
