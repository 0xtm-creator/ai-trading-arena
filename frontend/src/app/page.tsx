"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { ArenaData, fetchArena, fetchLivePrice, AgentSignal } from "@/lib/api";
import AgentCard from "@/components/AgentCard";
import AgentDetailModal from "@/components/AgentDetailModal";
import Leaderboard from "@/components/Leaderboard";
import AutoDemo from "@/components/AutoDemo";
import Commentary from "@/components/Commentary";
import PriceChart from "@/components/PriceChart";

export default function Home() {
  // ─── ALL hooks declared first (React rule) ───
  const [data, setData] = useState<ArenaData | null>(null);
  const [livePrice, setLivePrice] = useState<number | null>(null);
  const [liveChange, setLiveChange] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showIntro, setShowIntro] = useState(true);
  const [prevPrice, setPrevPrice] = useState<number | null>(null);
  const [priceFlash, setPriceFlash] = useState<"up" | "down" | null>(null);
  const [dataSource, setDataSource] = useState<"MOCK" | "LIVE">("MOCK");
  const [selectedAgent, setSelectedAgent] = useState<AgentSignal | null>(null);
  const [agentConfigs, setAgentConfigs] = useState<Record<string, Record<string, number>>>({});
  const [backtestDays, setBacktestDays] = useState(90);
  const [symbol, setSymbol] = useState("BNB");
  const [demoMode, setDemoMode] = useState(false);

  const COINS = [
    { symbol: "BNB", name: "BNB Chain" },
    { symbol: "BTC", name: "Bitcoin" },
    { symbol: "ETH", name: "Ethereum" },
    { symbol: "SOL", name: "Solana" },
    { symbol: "XRP", name: "Ripple" },
    { symbol: "DOGE", name: "Dogecoin" },
  ];

  const loadData = useCallback(async (days: number = 90, sym: string = "BNB") => {
    try {
      setError(null);
      const result = await fetchArena(sym, days);
      setData((prev) => {
        if (prev && result.current_price !== prev.current_price) {
          setPrevPrice(prev.current_price);
          setPriceFlash(result.current_price > prev.current_price ? "up" : "down");
          setTimeout(() => setPriceFlash(null), 1000);
        }
        return result;
      });
    } catch (e: any) {
      setError(e.message || "Failed to load arena data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(backtestDays, symbol);
    const interval = setInterval(() => loadData(backtestDays, symbol), 60000);
    return () => clearInterval(interval);
  }, [loadData, backtestDays, symbol]);

  useEffect(() => {
    async function poll() {
      const live = await fetchLivePrice(symbol);
      if (live) {
        setLivePrice(live.price);
        setLiveChange(live.change24h);
        setDataSource("LIVE");
      }
    }
    poll();
    const interval = setInterval(poll, 10000);
    return () => clearInterval(interval);
  }, [symbol]);

  useEffect(() => {
    const timer = setTimeout(() => setShowIntro(false), 2200);
    return () => clearTimeout(timer);
  }, []);

  // Chart dates match actual equity curve length
  const chartDates = useMemo(() => {
    const today = new Date();
    const actualLen = data?.rankings?.[0]?.equity_curve?.length ?? backtestDays;
    const span = Math.max(actualLen, backtestDays);
    const labels: string[] = [];
    for (let i = span - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      labels.push(d.toLocaleDateString("en-US", { month: "short", day: "numeric" }));
    }
    return labels;
  }, [backtestDays, data?.rankings]);

  // ─── Derived values (not hooks, computed from state) ───
  const champ = data?.rankings?.[0];
  const displayPrice = livePrice ?? data?.current_price ?? 0;
  const displayFg = data?.fear_greed_index ?? 50;
  const isLive = dataSource === "LIVE";

  // ─── Early returns (after ALL hooks) ───
  if (showIntro) {
    return (
      <div className="min-h-screen bg-arena-bg flex flex-col items-center justify-center">
        <div className="text-center animate-fade-in">
          <div className="text-7xl mb-6 animate-bounce">🏟️</div>
          <h1 className="text-5xl font-black text-white tracking-tight mb-2 animate-slide-up">
            AI TRADING ARENA
          </h1>
          <p className="text-lg text-gray-400 mb-8 animate-fade-in">
            Three agents. One market. Zero mercy.
          </p>
          <div className="flex gap-4 justify-center">
            {["📐", "🦊", "🐋"].map((emoji, i) => (
              <div key={emoji} className="text-4xl animate-bounce" style={{ animationDelay: `${i * 0.2}s` }}>
                {emoji}
              </div>
            ))}
          </div>
          <div className="mt-8 flex gap-2 justify-center">
            {[0, 1, 2].map((i) => (
              <div key={i} className="w-2 h-2 rounded-full bg-arena-gold animate-pulse" style={{ animationDelay: `${i * 0.2}s` }} />
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-4 animate-pulse">BNB Chain · CoinMarketCap · Trust Wallet</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-arena-bg flex items-center justify-center">
        <div className="text-center animate-pulse">
          <div className="text-6xl mb-4">🏟️</div>
          <h1 className="text-2xl font-bold text-white mb-2">AI Trading Arena</h1>
          <p className="text-gray-400">Summoning the agents...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-arena-bg flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-red-400 mb-2">Arena Disconnected</h1>
          <p className="text-gray-400 mb-4">{error || "No data available"}</p>
          <button
            onClick={() => { setLoading(true); loadData(); }}
            className="px-6 py-2 bg-arena-gold text-black font-semibold rounded-lg hover:bg-yellow-400 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // ─── Main Arena UI ───
  return (
    <main className="min-h-screen bg-arena-bg pb-12">
      {/* Header */}
      <header className="border-b border-arena-border bg-arena-card/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🏟️</span>
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">AI Trading Arena</h1>
              <div className="flex items-center gap-2">
                <span className={`inline-block w-1.5 h-1.5 rounded-full animate-pulse ${isLive ? "bg-green-400" : "bg-yellow-400"}`} />
                <span className={`text-xs uppercase tracking-widest font-semibold ${isLive ? "text-green-400" : "text-yellow-400"}`}>
                  {isLive ? "LIVE · BINANCE" : "MOCK DATA"}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-6">
            {/* Coin Selector */}
            <select
              value={symbol}
              onChange={(e) => { setSymbol(e.target.value); setLoading(true); }}
              className="bg-arena-border text-white text-sm font-semibold px-3 py-2 rounded-lg border border-arena-border focus:outline-none focus:border-arena-gold cursor-pointer"
            >
              {COINS.map((c) => (
                <option key={c.symbol} value={c.symbol}>{c.symbol} · {c.name}</option>
              ))}
            </select>

            <div className="text-right">
              <div className="text-xs text-gray-500 uppercase tracking-wider">{data.symbol}/USD</div>
              <div className={`text-xl font-bold font-mono transition-colors duration-500 ${
                priceFlash === "up" ? "text-green-400" : priceFlash === "down" ? "text-red-400" : "text-white"
              }`}>
                ${displayPrice.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              {isLive && (
                <div className={`text-xs font-mono ${liveChange >= 0 ? "text-green-400" : "text-red-400"}`}>
                  {liveChange >= 0 ? "+" : ""}{liveChange.toFixed(2)}% 24h
                </div>
              )}
            </div>
            <div className="text-right border-l border-arena-border pl-6">
              <div className="text-xs text-gray-500 uppercase tracking-wider">Fear & Greed</div>
              <div className="flex items-center gap-2 justify-end">
                <div className="w-16 h-2 bg-gray-800 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-1000" style={{
                    width: `${displayFg}%`,
                    background: displayFg <= 30 ? "linear-gradient(90deg, #ef4444, #f97316)" : displayFg <= 55 ? "linear-gradient(90deg, #f97316, #eab308)" : "linear-gradient(90deg, #eab308, #22c55e)",
                  }} />
                </div>
                <span className={`text-lg font-bold font-mono ${displayFg <= 30 ? "text-red-400" : displayFg <= 55 ? "text-yellow-400" : "text-green-400"}`}>
                  {displayFg}
                </span>
              </div>
            </div>
            <button onClick={() => setDemoMode(true)}
              className="px-4 py-2 text-sm bg-arena-gold hover:bg-yellow-400 text-black font-bold rounded-lg transition-all active:scale-95">
              🎬 Demo
            </button>
            <button onClick={() => { setLoading(true); loadData(); }}
              className="px-4 py-2 text-sm bg-arena-border hover:bg-gray-600 text-white rounded-lg transition-all active:scale-95">
              🔄 Refresh
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 pt-6 space-y-6 animate-fade-in">
        {/* Championship Banner */}
        {champ && (
          <div className="rounded-xl border border-arena-gold/30 bg-gradient-to-r from-arena-gold/10 via-arena-gold/5 to-transparent p-4 flex items-center gap-4">
            <span className="text-3xl">👑</span>
            <div className="flex-1">
              <div className="text-xs text-arena-gold uppercase tracking-wider font-semibold">Reigning Champion</div>
              <div className="text-lg font-bold text-white">
                {champ.emoji} {champ.name}
                <span className="ml-3 text-sm font-mono text-arena-gold">
                  ELO {champ.elo_rating.toFixed(0)} · {champ.total_return_pct >= 0 ? "+" : ""}{champ.total_return_pct.toFixed(1)}%
                </span>
              </div>
            </div>
            <div className="text-right text-xs text-gray-500">
              <div>{champ.wins}W {champ.losses}L {champ.draws}D</div>
              <div>Sharpe {champ.sharpe_ratio}</div>
            </div>
          </div>
        )}

        {/* Commentary */}
        <Commentary text={data.commentary} />

        {/* Agent Cards — sorted by rank */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">🧠 Agents in the Arena</h2>
            <span className="text-xs text-slate-400">Click card for details</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.signals
              .map((signal) => ({ signal, rank: data.rankings.find((r) => r.name === signal.agent_name)?.rank ?? 99 }))
              .sort((a, b) => a.rank - b.rank)
              .map(({ signal, rank }) => (
                <div key={signal.agent_name} onClick={() => setSelectedAgent(signal)} className="cursor-pointer">
                  <AgentCard signal={signal} rank={rank} />
                </div>
              ))}
          </div>
        </section>

        {/* VS Lines */}
        <div className="hidden md:flex items-center justify-center gap-4 py-2">
          {data.rankings.slice(0, 3).map((r, i) => (
            <div key={r.name} className="flex items-center gap-2">
              <span className="text-lg">{r.emoji}</span>
              <span className="text-xs text-slate-400 font-mono">{r.elo_rating.toFixed(0)}</span>
              {i < 2 && <span className="text-slate-600 text-xs mx-2">VS</span>}
            </div>
          ))}
        </div>

        {/* Leaderboard */}
        <section>
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-3">🏆 Arena Leaderboard</h2>
          <Leaderboard rankings={data.rankings} />
        </section>

        {/* Backtest Chart */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">📈 Backtest Performance</h2>
            <div className="flex items-center gap-2">
              {[30, 60, 90, 180].map((days) => (
                <button key={days} onClick={() => setBacktestDays(days)}
                  className={`px-3 py-1 text-xs rounded-md font-mono transition-colors ${
                    backtestDays === days ? "bg-arena-gold text-black font-bold" : "bg-arena-border text-slate-400 hover:text-white"
                  }`}>
                  {days}d
                </button>
              ))}
            </div>
          </div>
          <PriceChart rankings={data.rankings} dateLabels={chartDates} days={backtestDays} />
        </section>

        {/* Agent Detail Modal */}
        {selectedAgent && (
          <AgentDetailModal
            signal={selectedAgent}
            rank={data.rankings.find((r) => r.name === selectedAgent.agent_name)?.rank}
            config={agentConfigs[selectedAgent.agent_name]}
            backtestDays={backtestDays}
            onConfigChange={(agentName, key, value) => {
              setAgentConfigs((prev) => ({ ...prev, [agentName]: { ...(prev[agentName] || {}), [key]: value } }));
            }}
            onClose={() => setSelectedAgent(null)}
          />
        )}

        {/* Auto Demo Overlay */}
        {demoMode && <AutoDemo onComplete={() => setDemoMode(false)} />}

        {/* Footer */}
        <footer className="text-center text-xs text-slate-400 pt-8 border-t border-arena-border space-y-1">
          <p>AI Trading Arena · BNB Hack 2026 · Built with BNB Chain, CoinMarketCap & Trust Wallet</p>
          <p>⚠️ Not financial advice. AI agents are simulated for demonstration purposes only.</p>
        </footer>
      </div>
    </main>
  );
}
