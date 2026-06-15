"use client";

import { useMemo } from "react";
import { AgentSignal } from "@/lib/api";

const SIGNAL_STYLES: Record<
  string,
  { bg: string; border: string; text: string; glow: string; label: string; pulse: string }
> = {
  BUY: {
    bg: "bg-green-500/10",
    border: "border-green-500/40",
    text: "text-green-400",
    glow: "shadow-[0_0_40px_rgba(34,197,94,0.2)]",
    label: "🚀 BUY",
    pulse: "animate-pulse",
  },
  SELL: {
    bg: "bg-red-500/10",
    border: "border-red-500/40",
    text: "text-red-400",
    glow: "shadow-[0_0_40px_rgba(239,68,68,0.2)]",
    label: "🔻 SELL",
    pulse: "animate-pulse",
  },
  HOLD: {
    bg: "bg-gray-500/10",
    border: "border-gray-500/30",
    text: "text-gray-400",
    glow: "",
    label: "⏸️ HOLD",
    pulse: "",
  },
};

const RANK_BADGES: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

const RANK_BORDER_STYLES: Record<number, string> = {
  1: "border-arena-gold shadow-[0_0_40px_rgba(245,158,11,0.25)]",
  2: "border-slate-400 shadow-[0_0_30px_rgba(148,163,184,0.15)]",
  3: "border-orange-400 shadow-[0_0_30px_rgba(251,146,60,0.15)]",
};

const PERSONA_TAGS: Record<string, string> = {
  "Professor Alpha": "Technical Quant",
  "Madame Contrarian": "Sentiment Inverser",
  "Deep Blue": "On-Chain Tracker",
};

export default function AgentCard({
  signal,
  rank,
}: {
  signal: AgentSignal;
  rank?: number;
}) {
  const style = SIGNAL_STYLES[signal.signal] ?? SIGNAL_STYLES.HOLD;

  // Animated confidence ring
  const circumference = 2 * Math.PI * 22;
  const offset = circumference - (signal.confidence * circumference);

  const tag = PERSONA_TAGS[signal.agent_name] || "";

  const rankBorder = rank && RANK_BORDER_STYLES[rank] ? RANK_BORDER_STYLES[rank] : "border-arena-border";

  return (
    <div
      className={`relative rounded-xl border-2 ${style.bg} ${rankBorder} p-5 transition-all duration-500 hover:scale-[1.03] group`}
    >
      {/* Rank badge */}
      {rank && RANK_BADGES[rank] && (
        <div className="absolute -top-3 -right-3 text-2xl drop-shadow-lg z-10">
          {RANK_BADGES[rank]}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <span className="text-3xl">{signal.agent_emoji}</span>
            {signal.signal !== "HOLD" && (
              <span
                className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full ${
                  signal.signal === "BUY" ? "bg-green-400" : "bg-red-400"
                } ${style.pulse}`}
              />
            )}
          </div>
          <div>
            <h3 className="font-bold text-white text-sm">{signal.agent_name}</h3>
            <span className="text-xs text-gray-500 uppercase tracking-wider">
              {tag}
            </span>
          </div>
        </div>

        <span
          className={`text-xs font-bold px-2 py-1 rounded-md ${style.bg} ${style.text} border ${style.border}`}
        >
          {style.label}
        </span>
      </div>

      {/* Confidence ring + bar */}
      <div className="flex items-center gap-4 mb-3">
        {/* SVG ring */}
        <div className="relative w-[52px] h-[52px] shrink-0">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 52 52">
            <circle
              cx="26" cy="26" r="22"
              fill="none"
              stroke="#1f2937"
              strokeWidth="4"
            />
            <circle
              cx="26" cy="26" r="22"
              fill="none"
              stroke={
                signal.signal === "BUY" ? "#22c55e" : signal.signal === "SELL" ? "#ef4444" : "#6b7280"
              }
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-all duration-1000"
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white font-mono">
            {(signal.confidence * 100).toFixed(0)}
          </span>
        </div>

        {/* Text confidence */}
        <div className="flex-1">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>Confidence</span>
            <span className="font-mono">{(signal.confidence * 100).toFixed(0)}%</span>
          </div>
          <div className="h-2 bg-gray-800/50 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                signal.signal === "BUY"
                  ? "bg-gradient-to-r from-green-600 to-green-400"
                  : signal.signal === "SELL"
                  ? "bg-gradient-to-r from-red-600 to-red-400"
                  : "bg-gradient-to-r from-gray-600 to-gray-400"
              }`}
              style={{ width: `${signal.confidence * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Reasoning */}
      <div className="p-3 rounded-lg bg-black/20 border border-white/10 mb-3">
        <p className="text-sm text-gray-200 leading-relaxed line-clamp-3 italic">
          &ldquo;{signal.reasoning}&rdquo;
        </p>
      </div>

      {/* Entry / SL / TP */}
      {signal.entry_price && (
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="p-2 rounded-md bg-black/20 border border-white/5">
            <div className="text-gray-500 mb-0.5">Entry</div>
            <div className="font-mono text-white font-semibold">
              ${signal.entry_price.toFixed(2)}
            </div>
          </div>
          {signal.stop_loss ? (
            <div className="p-2 rounded-md bg-red-500/5 border border-red-500/10">
              <div className="text-gray-500 mb-0.5">Stop Loss</div>
              <div className="font-mono text-red-400 font-semibold">
                ${signal.stop_loss.toFixed(2)}
              </div>
            </div>
          ) : (
            <div className="p-2 rounded-md bg-black/20 border border-white/5">
              <div className="text-slate-400 mb-0.5">Stop Loss</div>
              <div className="font-mono text-slate-400">—</div>
            </div>
          )}
          {signal.take_profit ? (
            <div className="p-2 rounded-md bg-green-500/5 border border-green-500/10">
              <div className="text-gray-500 mb-0.5">Take Profit</div>
              <div className="font-mono text-green-400 font-semibold">
                ${signal.take_profit.toFixed(2)}
              </div>
            </div>
          ) : (
            <div className="p-2 rounded-md bg-black/20 border border-white/5">
              <div className="text-slate-400 mb-0.5">Take Profit</div>
              <div className="font-mono text-slate-400">—</div>
            </div>
          )}
        </div>
      )}

      {/* Hover detail */}
      <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none
        bg-gradient-to-t from-arena-gold/5 to-transparent" />
    </div>
  );
}
