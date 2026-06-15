"use client";

import { useState } from "react";
import { RankingEntry } from "@/lib/api";

const RANK_MEDALS: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

const RANK_ROW_STYLES: Record<number, string> = {
  1: "bg-yellow-500/5 border-yellow-500/20",
  2: "bg-gray-300/5 border-gray-400/15",
  3: "bg-orange-500/5 border-orange-500/15",
};

const AGENT_COLORS: Record<string, string> = {
  "Professor Alpha": "#f59e0b",
  "Madame Contrarian": "#a855f7",
  "Deep Blue": "#3b82f6",
};

export default function Leaderboard({
  rankings,
}: {
  rankings: RankingEntry[];
}) {
  const [expanded, setExpanded] = useState<string | null>(null);

  if (!rankings.length) {
    return (
      <div className="rounded-xl border border-arena-border bg-arena-card p-12 text-center text-gray-500">
        No rankings yet. Let the agents battle!
      </div>
    );
  }

  const maxReturn = Math.max(
    ...rankings.map((r) => Math.abs(r.total_return_pct)),
    1
  );

  return (
    <div className="rounded-xl border border-arena-border bg-arena-card overflow-hidden">
      {/* Table header */}
      <div className="grid grid-cols-[auto_1fr_repeat(4,90px)] gap-3 px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-widest border-b border-arena-border bg-black/20">
        <div className="w-8">Rank</div>
        <div>Agent</div>
        <div className="text-right">ELO</div>
        <div className="text-right">Return</div>
        <div className="text-right">Win Rate</div>
        <div className="text-right">Drawdown</div>
      </div>

      {/* Rows */}
      {rankings.map((entry, idx) => {
        const rowStyle = RANK_ROW_STYLES[entry.rank] || "";
        const isPositive = entry.total_return_pct >= 0;
        const isExpanded = expanded === entry.name;
        const color = AGENT_COLORS[entry.name] || "#6b7280";

        return (
          <div key={entry.name}>
            <div
              onClick={() => setExpanded(isExpanded ? null : entry.name)}
              className={`grid grid-cols-[auto_1fr_repeat(4,90px)] gap-3 px-5 py-4 items-center border-b border-arena-border/30 last:border-0 transition-all duration-300 hover:bg-white/[0.03] cursor-pointer animate-slide-up ${rowStyle}`}
              style={{ animationDelay: `${idx * 0.1}s` }}
            >
              {/* Rank */}
              <div className="w-8 text-center">
                {RANK_MEDALS[entry.rank] ? (
                  <span className={`text-xl ${entry.rank === 1 ? "animate-bounce" : ""}`}>
                    {RANK_MEDALS[entry.rank]}
                  </span>
                ) : (
                  <span className="text-slate-400 font-mono text-sm">{entry.rank}</span>
                )}
              </div>

              {/* Agent info */}
              <div className="flex items-center gap-3">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-lg"
                  style={{ background: `${color}15` }}
                >
                  {entry.emoji}
                </div>
                <div>
                  <div className="font-semibold text-white text-sm">{entry.name}</div>
                  <div className="text-xs text-slate-400 font-mono">
                    {entry.total_trades} trades · Sharpe {entry.sharpe_ratio}
                  </div>
                </div>
              </div>

              {/* ELO */}
              <div className="text-right">
                <span
                  className="font-mono text-white font-bold text-sm"
                  style={{ color }}
                >
                  {entry.elo_rating.toFixed(0)}
                </span>
                <div className="text-xs text-slate-400">
                  {entry.wins}W {entry.losses}L {entry.draws}D
                </div>
              </div>

              {/* Return */}
              <div className="text-right">
                <div
                  className={`font-mono font-semibold text-sm ${
                    isPositive ? "text-green-400" : "text-red-400"
                  }`}
                >
                  {isPositive ? "+" : ""}
                  {entry.total_return_pct.toFixed(1)}%
                </div>
                <div className="mt-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-1000 ${
                      isPositive ? "bg-gradient-to-r from-green-600 to-green-400" : "bg-gradient-to-r from-red-600 to-red-400"
                    }`}
                    style={{
                      width: `${Math.min(
                        (Math.abs(entry.total_return_pct) / maxReturn) * 100,
                        100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              {/* Win Rate */}
              <div className="text-right">
                <span className="font-mono text-sm text-gray-300">
                  {entry.win_rate.toFixed(0)}%
                </span>
              </div>

              {/* Max Drawdown */}
              <div className="text-right">
                <span className="font-mono text-sm text-red-400">
                  -{entry.max_drawdown_pct.toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Expanded detail row */}
            {isExpanded && (
              <div className="px-5 py-4 bg-black/20 border-b border-arena-border/30 animate-fade-in">
                <div className="grid grid-cols-4 gap-4 text-xs">
                  <div>
                    <span className="text-gray-500">Sharpe Ratio</span>
                    <div className="font-mono text-white mt-0.5">
                      {entry.sharpe_ratio}
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-500">Total Trades</span>
                    <div className="font-mono text-white mt-0.5">
                      {entry.total_trades}
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-500">Win/Loss/Draw</span>
                    <div className="font-mono text-white mt-0.5">
                      {entry.wins}W / {entry.losses}L / {entry.draws}D
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-500">Strategy</span>
                    <div className="text-white mt-0.5 text-[11px]">
                      {entry.name === "Professor Alpha"
                        ? "RSI/MACD/BB Quant"
                        : entry.name === "Madame Contrarian"
                        ? "Fear & Greed Inverse"
                        : "Whale Flow Tracking"}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
