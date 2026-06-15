/**
 * API client for the AI Trading Arena backend.
 */

export interface AgentSignal {
  agent_name: string;
  agent_emoji: string;
  signal: "BUY" | "SELL" | "HOLD";
  confidence: number;
  reasoning: string;
  entry_price: number | null;
  stop_loss: number | null;
  take_profit: number | null;
}

export interface TradePoint {
  day: number;
  action: string;
  price: number;
}

export interface RankingEntry {
  rank: number;
  name: string;
  emoji: string;
  elo_rating: number;
  wins: number;
  losses: number;
  draws: number;
  elo_history: number[];
  total_return_pct: number;
  sharpe_ratio: number;
  max_drawdown_pct: number;
  win_rate: number;
  total_trades: number;
  equity_curve: number[];
  trades?: TradePoint[];
}

export interface ArenaData {
  symbol: string;
  current_price: number;
  fear_greed_index: number;
  timestamp: number;
  signals: AgentSignal[];
  rankings: RankingEntry[];
  commentary: string;
}

const API_BASE = "/api";

export async function fetchArena(symbol: string = "BNB", count: number = 90): Promise<ArenaData> {
  const res = await fetch(`${API_BASE}/arena?symbol=${symbol}&count=${count}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return res.json();
}

export async function fetchSignals(symbol: string = "BNB"): Promise<{
  symbol: string;
  current_price: number;
  fear_greed_index: number;
  signals: AgentSignal[];
}> {
  const res = await fetch(`${API_BASE}/signals?symbol=${symbol}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return res.json();
}

/**
 * Fetch live BNB price from Binance public API (browser-side, through VPN).
 * No API key needed. Returns null if unreachable.
 */
export async function fetchLivePrice(symbol: string = "BNB"): Promise<{
  price: number;
  change24h: number;
} | null> {
  try {
    const pair = `${symbol}USDT`;
    const [tickerRes, dayRes] = await Promise.all([
      fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${pair}`, { cache: "no-store" }),
      fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${pair}`, { cache: "no-store" }),
    ]);
    if (!tickerRes.ok || !dayRes.ok) return null;
    const ticker = await tickerRes.json();
    const day = await dayRes.json();
    return {
      price: parseFloat(ticker.price),
      change24h: parseFloat(day.priceChangePercent),
    };
  } catch {
    return null;
  }
}
