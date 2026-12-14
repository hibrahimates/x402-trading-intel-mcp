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

async function callApi(path: string, params: Record<string, string | number | boolean | undefined>): Promise<ToolResult> {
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

const server = new McpServer({ name: "x402-trading-intel", version: "2.1.0" });

const EVM_AND_SOLANA = ["base", "ethereum", "bsc", "arbitrum", "polygon", "avalanche", "optimism", "solana"] as const;

server.registerTool(
  "check_token_safety",
  {
    description:
      "Pre-trade token risk check on Base, Ethereum, BSC, Arbitrum, Polygon, Avalanche, Optimism or Solana. Combines market data (liquidity, volume, price) with GoPlus, honeypot.is, RugCheck and Jupiter audit data into a 0-100 score, a SAFE/CAUTION/DANGER verdict and a list of flags. Costs 0.005 USDC per call.",
    inputSchema: {
      chain: z.enum(EVM_AND_SOLANA).describe("Chain the token is on"),
      address: z.string().describe("Token contract address (0x...) or Solana mint"),
    },
  },
  async ({ chain, address }) => callApi("/v1/token-safety", { chain, address }),
);

server.registerTool(
  "get_perp_funding_arb",
  {
    description:
      "Perpetual funding rates from Hyperliquid, OKX, Bybit, dYdX v4 and Aster, normalized to 8h percent and APR, with ranked cross-venue funding spreads. Omit symbol to get the top-ranked opportunities. Costs 0.005 USDC per call.",
    inputSchema: {
      symbol: z.string().optional().describe("Comma-separated base assets, e.g. BTC,ETH,SOL"),
      limit: z.number().int().min(1).max(100).optional().describe("Number of ranked results (default 15)"),
      minVenues: z.number().int().min(2).max(5).optional().describe("Minimum venues listing the asset (default 3)"),
      minOiUsd: z.number().min(0).optional().describe("Ignore venue markets below this open interest in USD (default 100000)"),
    },
  },
  async ({ symbol, limit, minVenues, minOiUsd }) =>
    callApi("/v1/perp-funding", { symbol, limit, minVenues, minOiUsd }),
);

server.registerTool(
  "scan_new_pools",
  {
    description:
      "Rug-pull scan of freshly created DEX pools on Base, Ethereum, BSC, Arbitrum or Solana. Each pool gets liquidity, price, FDV, recent buy/sell activity, honeypot and contract checks, a 0-100 score and a SAFE/CAUTION/HIGH_RISK verdict. Costs 0.01 USDC per call.",
    inputSchema: {
      chain: z.enum(["base", "solana", "ethereum", "bsc", "arbitrum"]).optional().describe("Chain to scan (default base)"),
      limit: z.number().int().min(1).max(20).optional().describe("Number of pools (default 10)"),
      minLiquidityUsd: z.number().min(0).optional().describe("Ignore pools below this liquidity in USD (default 1000)"),
      sort: z.enum(["newest", "score", "liquidity"]).optional().describe("Sort order (default newest)"),
    },
  },
  async ({ chain, limit, minLiquidityUsd, sort }) =>
    callApi("/v1/new-pools", { chain, limit, minLiquidityUsd, sort }),
);

server.registerTool(
  "get_spot_perp_basis_arb",
  {
    description:
      "Spot vs perpetual basis and cash-and-carry scanner. Compares Bybit and OKX spot prices with perp prices and funding on Hyperliquid, OKX, Bybit, dYdX v4 and Aster, plus Bybit dated futures, and ranks trades by basis and expected carry APR. Costs 0.01 USDC per call.",
    inputSchema: {
      symbol: z.string().optional().describe("Comma-separated base assets, e.g. BTC,ETH"),
      limit: z.number().int().min(1).max(100).optional().describe("Number of ranked results (default 15)"),
      minOiUsd: z.number().min(0).optional().describe("Ignore perp markets below this open interest in USD (default 500000)"),
      minSpotVolUsd: z.number().min(0).optional().describe("Ignore spot markets below this 24h volume in USD (default 1000000)"),
      includeReverse: z.boolean().optional().describe("Also include short-spot / long-perp trades, which require borrowing (default false)"),
    },
  },
  async ({ symbol, limit, minOiUsd, minSpotVolUsd, includeReverse }) =>
    callApi("/v1/basis-arb", { symbol, limit, minOiUsd, minSpotVolUsd, includeReverse }),
);

server.registerTool(
  "get_crypto_news",
  {
    description:
      "Latest crypto news headlines from CoinDesk, Cointelegraph, Decrypt, The Block, CryptoSlate and Bitcoinist, de-duplicated and sorted newest first, with detected coins, a headline sentiment score and a sentiment overview. Filter by coin ticker, keyword and time window. Costs 0.002 USDC per call.",
    inputSchema: {
      coin: z.string().optional().describe("Coin ticker filter, e.g. BTC, ETH, SOL"),
      q: z.string().optional().describe("Keyword filter, e.g. ETF, hack, stablecoin"),
      hours: z.number().int().min(1).max(168).optional().describe("Look-back window in hours (default 24)"),
      limit: z.number().int().min(1).max(50).optional().describe("Articles to return (default 20)"),
    },
  },
  async ({ coin, q, hours, limit }) => callApi("/v1/crypto-news", { coin, q, hours, limit }),
);

server.registerTool(
  "get_prediction_markets",
  {
    description:
      "Polymarket prediction market odds. Search by keyword (elections, crypto prices, macro, sports) or list top markets by 24h volume, liquidity, biggest 24h probability moves or soonest ending. Returns implied probabilities, 24h and 7d change, bid/ask, volume, liquidity, end date and link. Costs 0.005 USDC per call.",
    inputSchema: {
      q: z.string().optional().describe("Keyword search, e.g. bitcoin, fed rates, election"),
      sort: z.enum(["volume", "movers", "liquidity", "ending"]).optional().describe("Ranking (default volume)"),
      limit: z.number().int().min(1).max(50).optional().describe("Markets to return (default 10)"),
      minVolume24h: z.number().min(0).optional().describe("Skip markets below this 24h USD volume"),
    },
  },
  async ({ q, sort, limit, minVolume24h }) => callApi("/v1/prediction-markets", { q, sort, limit, minVolume24h }),
);

server.registerTool(
  "get_weather",
  {
    description:
      "Current weather, next 24 hours hour by hour and a daily forecast up to 16 days (rain probability, UV, sunrise and sunset) plus the current air quality index, for any city or coordinates. Costs 0.002 USDC per call.",
    inputSchema: {
      city: z.string().optional().describe("City, optionally with country, e.g. Berlin or Austin, US"),
      lat: z.number().min(-90).max(90).optional().describe("Latitude (use with lon instead of city)"),
      lon: z.number().min(-180).max(180).optional().describe("Longitude"),
      days: z.number().int().min(1).max(16).optional().describe("Daily forecast days (default 3)"),
      units: z.enum(["metric", "imperial"]).optional().describe("Units (default metric)"),
    },
  },
  async ({ city, lat, lon, days, units }) => callApi("/v1/weather", { city, lat, lon, days, units }),
);

server.registerTool(
  "get_air_quality",
  {
    description:
      "Air quality for any city or coordinates: US and European AQI with health category and advice, dominant pollutant, PM2.5, PM10, ozone, NO2, SO2, CO, pollen (Europe) and an hourly AQI forecast with peak and cleanest hours. Costs 0.002 USDC per call.",
    inputSchema: {
      city: z.string().optional().describe("City, optionally with country, e.g. Delhi or Paris, FR"),
      lat: z.number().min(-90).max(90).optional().describe("Latitude (use with lon instead of city)"),
      lon: z.number().min(-180).max(180).optional().describe("Longitude"),
      hours: z.number().int().min(1).max(120).optional().describe("Hourly forecast length (default 24)"),
    },
  },
  async ({ city, lat, lon, hours }) => callApi("/v1/air-quality", { city, lat, lon, hours }),
);

await server.connect(new StdioServerTransport());
