"use client";

import { useMemo } from "react";
import { RankingEntry } from "@/lib/api";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

const CHART_COLORS: Record<string, string> = {
  "Professor Alpha": "#f59e0b",
  "Madame Contrarian": "#a855f7",
  "Deep Blue": "#3b82f6",
};

const AGENT_EMOJIS: Record<string, string> = {
  "Professor Alpha": "📐",
  "Madame Contrarian": "🦊",
  "Deep Blue": "🐋",
};

export default function PriceChart({
  rankings,
  dateLabels,
  days,
}: {
  rankings: RankingEntry[];
  trades?: Record<string, any[]>;
  dateLabels?: string[];
  days?: number;
}) {
  const n = days ?? 90;

  const dateRange = useMemo(() => {
    if (dateLabels && dateLabels.length > 0) {
      return `${dateLabels[0]} – ${dateLabels[dateLabels.length - 1]}`;
    }
    const today = new Date();
    const start = new Date(today);
    start.setDate(start.getDate() - n);
    const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    return `${fmt(start)} – ${fmt(today)}`;
  }, [dateLabels, n]);

  // X-axis ticks: show ~6 labels
  const xTicks = useMemo(() => {
    if (!dateLabels || dateLabels.length === 0) return undefined;
    const step = Math.max(1, Math.floor(dateLabels.length / 6));
    const ticks: number[] = [];
    for (let i = 0; i < dateLabels.length; i += step) {
      ticks.push(i);
    }
    const last = dateLabels.length - 1;
    if (ticks[ticks.length - 1] !== last) ticks.push(last);
    return ticks;
  }, [dateLabels]);

  // Collect buy/sell markers from all agents
  const markers: { x: number; y: number; action: string; agent: string; emoji: string }[] = [];
  for (const r of rankings) {
    if (!r.trades) continue;
    for (const t of r.trades) {
      const idx = t.day - 20; // backtest starts at day 20
      if (idx >= 0 && idx < r.equity_curve.length) {
        markers.push({
          x: idx,
          y: r.equity_curve[idx],
          action: t.action,
          agent: r.name,
          emoji: AGENT_EMOJIS[r.name] || "",
        });
      }
    }
  }

  if (!rankings.length || !rankings[0]?.equity_curve?.length) {
    return (
      <div className="rounded-xl border border-arena-border bg-arena-card p-8 text-center text-slate-400">
        No performance data yet. Run a backtest first.
      </div>
    );
  }

  // Build equity curve trade-point maps for ALL agents
  const allTradeMaps: Record<string, Record<number, "BUY" | "SELL">> = {};
  for (const r of rankings) {
    const map: Record<number, "BUY" | "SELL"> = {};
    if (r.trades) {
      for (const t of r.trades) {
        const idx = t.day - 20;
        if (idx >= 0 && idx < r.equity_curve.length) {
          map[idx] = t.action as "BUY" | "SELL";
        }
      }
    }
    allTradeMaps[r.name] = map;
  }

  // Build combined dataset — downsample to max 150 points
  const maxLen = Math.max(...rankings.map((r) => r.equity_curve.length));
  const sampleStepInterv = Math.max(1, Math.floor(maxLen / 150));
  const chartData: Record<string, number | string | null>[] = [];

  for (let i = 0; i < maxLen; i++) {
    if (i % sampleStepInterv !== 0 && i !== maxLen - 1) continue;
    const point: Record<string, number | string | null> = { index: i };
    for (const r of rankings) {
      const curve = r.equity_curve;
      if (i < curve.length) {
        point[r.name] = parseFloat(curve[i].toFixed(2));
        // Marker keys per agent
        const bk = `_buy_${r.name}`;
        const sk = `_sell_${r.name}`;
        const tm = allTradeMaps[r.name];
        if (tm[i]) {
          if (tm[i] === "BUY") point[bk] = curve[i];
          else point[sk] = curve[i];
        } else {
          point[bk] = null;
          point[sk] = null;
        }
      }
    }
    chartData.push(point);
  }

  return (
    <div className="rounded-xl border border-arena-border bg-arena-card p-5">
      <div className="flex items-center justify-end mb-2">
        <span className="text-xs text-slate-400 font-mono">{dateRange}</span>
      </div>
      <ResponsiveContainer width="100%" height={360}>
        <LineChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis
            dataKey="index"
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            stroke="#334155"
            tickLine={false}
            axisLine={false}
            ticks={xTicks}
            tickFormatter={(i: number) => (dateLabels && dateLabels[i]) ? dateLabels[i] : ""}
          />
          <YAxis
            tick={{ fill: "#94a3b8", fontSize: 12 }}
            tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`}
            stroke="#334155"
            width={55}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#111827",
              border: "1px solid #374151",
              borderRadius: "8px",
              fontSize: "13px",
              color: "#e2e8f0",
            }}
            formatter={(value: number, name: string) => [
              `$${value.toFixed(2)}`,
              name,
            ]}
            labelFormatter={(label: any) => {
              const idx = Number(label);
              if (dateLabels && dateLabels[idx]) return dateLabels[idx];
              return `Day ${label}`;
            }}
          />
          <Legend wrapperStyle={{ fontSize: "13px", color: "#94a3b8" }} />
          {rankings.map((r) => (
            <Line
              key={r.name}
              type="monotone"
              dataKey={r.name}
              name={`${AGENT_EMOJIS[r.name] || ""} ${r.name}`}
              stroke={CHART_COLORS[r.name] || "#6b7280"}
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 4 }}
              isAnimationActive={false}
              connectNulls={false}
            />
          ))}
          {/* Buy/Sell dots per agent */}
          {rankings.flatMap((r) => [
            <Line
              key={`buy_${r.name}`}
              type="monotone"
              dataKey={`_buy_${r.name}`}
              stroke="none"
              dot={{ r: 5, fill: "#22c55e", stroke: "#fff", strokeWidth: 1.5 }}
              isAnimationActive={false}
              legendType="none"
              connectNulls={false}
            />,
            <Line
              key={`sell_${r.name}`}
              type="monotone"
              dataKey={`_sell_${r.name}`}
              stroke="none"
              dot={{ r: 5, fill: "#ef4444", stroke: "#fff", strokeWidth: 1.5 }}
              isAnimationActive={false}
              legendType="none"
              connectNulls={false}
            />,
          ])}
        </LineChart>
      </ResponsiveContainer>
      {/* Buy/Sell legend */}
      <div className="flex flex-wrap items-center gap-3 mt-3 justify-center">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-green-500 border border-white inline-block" />
          <span className="text-xs text-slate-400">Buy</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-red-500 border border-white inline-block" />
          <span className="text-xs text-slate-400">Sell</span>
        </div>
        {markers.length > 0 && (
          <span className="text-xs text-slate-500">
            ({markers.length} trade points across all agents)
          </span>
        )}
      </div>
    </div>
  );
}
