"use client";

import { useEffect, useState } from "react";
import { AgentSignal, RankingEntry } from "@/lib/api";

interface TradeDetail {
  day: number;
  date: string;
  action: string;
  price: number;
  amount: number;
  value: number;
  confidence: number;
  reasoning: string;
  pnl: number | null;
}

interface AgentDetail {
  name: string;
  emoji: string;
  description: string;
  strategy: string;
  parameters: Record<string, number>;
  backtest: {
    total_return_pct: number;
    sharpe_ratio: number;
    max_drawdown_pct: number;
    win_rate: number;
    total_trades: number;
  };
  trades: TradeDetail[];
  equity_curve: number[];
}

interface ConfigField {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
}

const CONFIG_FIELDS: Record<string, ConfigField[]> = {
  "Professor Alpha": [
    { key: "rsi_oversold", label: "RSI Oversold", min: 20, max: 45, step: 1, unit: "" },
    { key: "rsi_overbought", label: "RSI Overbought", min: 60, max: 85, step: 1, unit: "" },
    { key: "stop_loss_pct", label: "Stop Loss", min: 1, max: 10, step: 0.5, unit: "%" },
    { key: "take_profit_pct", label: "Take Profit", min: 2, max: 20, step: 0.5, unit: "%" },
  ],
  "Madame Contrarian": [
    { key: "fear_buy_threshold", label: "Fear Buy Level", min: 25, max: 55, step: 1, unit: "" },
    { key: "greed_sell_threshold", label: "Greed Sell Level", min: 60, max: 90, step: 1, unit: "" },
    { key: "stop_loss_pct", label: "Stop Loss", min: 2, max: 15, step: 0.5, unit: "%" },
    { key: "take_profit_pct", label: "Take Profit", min: 5, max: 30, step: 0.5, unit: "%" },
  ],
  "Deep Blue": [
    { key: "volume_spike_threshold", label: "Volume Spike Threshold", min: 1.5, max: 5, step: 0.1, unit: "x" },
    { key: "stop_loss_pct", label: "Stop Loss", min: 2, max: 12, step: 0.5, unit: "%" },
    { key: "take_profit_pct", label: "Take Profit", min: 3, max: 25, step: 0.5, unit: "%" },
  ],
};

const STRATEGY_DESCRIPTIONS: Record<string, string> = {
  "Professor Alpha": "Uses RSI, MACD, and Bollinger Bands to identify overbought/oversold conditions. Enters on technical confluence, exits when indicators reverse. Disciplined stop-loss and take-profit targets.",
  "Madame Contrarian": "Inverts market sentiment. Buys aggressively when Fear & Greed Index signals extreme fear (panic selling). Sells when euphoria peaks. Higher risk tolerance with wider stops.",
  "Deep Blue": "Monitors volume anomalies and on-chain whale movements. Detects accumulation patterns through volume-price divergence. Follows trend momentum confirmed by large-wallet flows.",
};

export default function AgentDetailModal({
  signal,
  rank,
  onClose,
  onConfigChange,
  config,
  backtestDays = 90,
}: {
  signal: AgentSignal;
  rank?: number;
  onClose: () => void;
  onConfigChange?: (agentName: string, key: string, value: number) => void;
  config?: Record<string, number>;
  backtestDays?: number;
}) {
  const [detail, setDetail] = useState<AgentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"trades" | "config" | "follow">("trades");
  const [localConfig, setLocalConfig] = useState<Record<string, number>>(config || {});

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/agent/${encodeURIComponent(signal.agent_name)}?count=${backtestDays}`);
        if (res.ok) {
          const data = await res.json();
          setDetail(data);
          if (!config) {
            setLocalConfig(data.parameters || {});
          }
        }
      } catch (e) {
        console.error("Failed to load agent detail", e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [signal.agent_name, backtestDays]);

  const fields = CONFIG_FIELDS[signal.agent_name] || [];
  const isPositive = detail ? detail.backtest.total_return_pct >= 0 : false;
  const strategy = STRATEGY_DESCRIPTIONS[signal.agent_name] || "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div
        className="bg-arena-card border border-arena-border rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-arena-card border-b border-arena-border p-5 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{signal.agent_emoji}</span>
            <div>
              <h2 className="text-xl font-bold text-white">{signal.agent_name}</h2>
              <p className="text-xs text-slate-300">{signal.agent_name === "Professor Alpha" ? "Technical Quant" : signal.agent_name === "Madame Contrarian" ? "Sentiment Inverser" : "On-Chain Tracker"}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white text-2xl leading-none">&times;</button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-arena-border">
          {(["trades", "config", "follow"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-3 text-sm font-semibold transition-colors ${
                tab === t
                  ? "text-white border-b-2 border-arena-gold bg-arena-gold/5"
                  : "text-slate-400 hover:text-gray-200"
              }`}
            >
              {t === "trades" ? "📋 Trade History" : t === "config" ? "⚙️ Parameters" : "💰 Copy Trade"}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-5">
          {loading ? (
            <div className="text-center py-8 text-gray-500 animate-pulse">Loading agent data...</div>
          ) : !detail ? (
            <div className="text-center py-8 text-red-400">Failed to load data</div>
          ) : (
            <>
              {/* ── Trade History Tab ── */}
              {tab === "trades" && (
                <div>
                  {/* Summary cards */}
                  <div className="grid grid-cols-4 gap-3 mb-4">
                    {[
                      { label: "Return", value: `${isPositive ? "+" : ""}${detail.backtest.total_return_pct.toFixed(1)}%`, color: isPositive ? "text-green-400" : "text-red-400" },
                      { label: "Sharpe", value: detail.backtest.sharpe_ratio.toFixed(2), color: "text-white" },
                      { label: "Win Rate", value: `${detail.backtest.win_rate.toFixed(0)}%`, color: "text-white" },
                      { label: "Trades", value: String(detail.backtest.total_trades), color: "text-white" },
                    ].map((s) => (
                      <div key={s.label} className="p-3 rounded-lg bg-black/20 border border-white/5 text-center">
                        <div className="text-xs text-gray-500 mb-0.5">{s.label}</div>
                        <div className={`font-mono font-bold text-sm ${s.color}`}>{s.value}</div>
                      </div>
                    ))}
                  </div>

                  {/* Strategy */}
                  <div className="mb-4 p-3 rounded-lg bg-arena-gold/5 border border-arena-gold/10">
                    <div className="text-xs text-arena-gold font-semibold mb-1">Strategy</div>
                    <p className="text-xs text-slate-300 leading-relaxed">{strategy}</p>
                  </div>

                  {/* Trade list */}
                  <div className="text-xs text-gray-500 font-semibold mb-2">Trade Log</div>
                  {detail.trades.length === 0 ? (
                    <div className="text-center py-4 text-slate-400 text-sm">No trades in backtest period</div>
                  ) : (
                    <div className="space-y-1 max-h-[300px] overflow-y-auto">
                      {detail.trades.map((t, i) => (
                        <div
                          key={i}
                          className={`flex items-center gap-3 p-2.5 rounded-lg text-xs ${
                            t.action === "BUY" ? "bg-green-500/5 border border-green-500/10" : "bg-red-500/5 border border-red-500/10"
                          }`}
                        >
                          <div className="w-[75px] text-slate-300 font-mono text-sm">{t.date}</div>
                          <div className={`font-bold w-10 ${t.action === "BUY" ? "text-green-400" : "text-red-400"}`}>
                            {t.action}
                          </div>
                          <div className="font-mono text-white w-[80px] text-right text-sm">
                            ${t.price.toFixed(2)}
                          </div>
                          <div className="text-slate-300 w-[70px] text-right text-sm">
                            {t.amount.toFixed(4)}
                          </div>
                          <div className="text-slate-300 w-[90px] text-right font-mono text-sm">
                            ${t.value.toFixed(0)}
                          </div>
                          {t.pnl !== null && t.pnl !== undefined ? (
                            <div className={`font-mono font-bold w-[70px] text-right text-sm ${t.pnl >= 0 ? "text-green-400" : "text-red-400"}`}>
                              {t.pnl >= 0 ? "+" : ""}{t.pnl.toFixed(1)}%
                            </div>
                          ) : (
                            <div className="w-[70px]" />
                          )}
                          <div className="flex-1 text-slate-400 truncate text-sm">
                            {t.reasoning.length > 55 ? t.reasoning.slice(0, 55) + "..." : t.reasoning}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── Config Tab ── */}
              {tab === "config" && (
                <div>
                  <p className="text-xs text-gray-500 mb-4">
                    Tune {signal.agent_name}&apos;s parameters. Changes affect future signals and backtests.
                  </p>
                  <div className="space-y-4">
                    {fields.map((field) => {
                      const val = localConfig[field.key] ?? field.min;
                      return (
                        <div key={field.key}>
                          <div className="flex justify-between text-xs mb-1.5">
                            <span className="text-gray-300 font-medium">{field.label}</span>
                            <span className="font-mono text-white">
                              {val}{field.unit}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={field.min}
                            max={field.max}
                            step={field.step}
                            value={val}
                            onChange={(e) => {
                              const newVal = parseFloat(e.target.value);
                              setLocalConfig((prev) => ({ ...prev, [field.key]: newVal }));
                              onConfigChange?.(signal.agent_name, field.key, newVal);
                            }}
                            className="w-full h-2 bg-gray-800 rounded-full appearance-none cursor-pointer accent-arena-gold"
                          />
                          <div className="flex justify-between text-xs text-slate-400 mt-0.5">
                            <span>{field.min}{field.unit}</span>
                            <span>{field.max}{field.unit}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ── Follow / Copy Trade Tab ── */}
              {tab === "follow" && (
                <div>
                  <div className="p-4 rounded-xl bg-arena-gold/5 border border-arena-gold/20 mb-4">
                    <div className="text-sm text-arena-gold font-bold mb-2">📡 Live Signal</div>
                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div className="p-3 rounded-lg bg-black/20">
                        <div className="text-xs text-gray-500 mb-0.5">Action</div>
                        <div className={`font-bold text-sm ${signal.signal === "BUY" ? "text-green-400" : signal.signal === "SELL" ? "text-red-400" : "text-gray-400"}`}>
                          {signal.signal}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-black/20">
                        <div className="text-xs text-gray-500 mb-0.5">Confidence</div>
                        <div className="font-mono font-bold text-sm text-white">
                          {(signal.confidence * 100).toFixed(0)}%
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-black/20">
                        <div className="text-xs text-gray-500 mb-0.5">Entry Price</div>
                        <div className="font-mono font-bold text-sm text-white">
                          {signal.entry_price ? `$${signal.entry_price.toFixed(2)}` : "—"}
                        </div>
                      </div>
                    </div>
                    {signal.entry_price && (
                      <div className="grid grid-cols-2 gap-3 mt-3">
                        <div className="p-3 rounded-lg bg-red-500/5 border border-red-500/10 text-center">
                          <div className="text-xs text-gray-500 mb-0.5">Stop Loss</div>
                          <div className="font-mono font-bold text-red-400">
                            {signal.stop_loss ? `$${signal.stop_loss.toFixed(2)}` : "—"}
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-green-500/5 border border-green-500/10 text-center">
                          <div className="text-xs text-gray-500 mb-0.5">Take Profit</div>
                          <div className="font-mono font-bold text-green-400">
                            {signal.take_profit ? `$${signal.take_profit.toFixed(2)}` : "—"}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="p-4 rounded-xl bg-black/20 border border-white/5">
                    <div className="text-sm text-white font-bold mb-2">🔗 How to Follow</div>
                    <ol className="text-xs text-slate-300 space-y-2 list-decimal list-inside">
                      <li>Copy the signal above (Action, Entry, SL, TP)</li>
                      <li>Open Trust Wallet or your preferred DEX</li>
                      <li>Execute the same trade on BNB Chain</li>
                      <li className="text-gray-500">
                        Coming soon: One-click follow via Trust Wallet Agent Kit
                      </li>
                    </ol>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-arena-border p-4 flex justify-between items-center">
          <div className="text-xs text-slate-400">
            BNB Hack 2026 · AI Trading Arena
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm bg-arena-border hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
