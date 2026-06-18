"use client";

import { useEffect, useState, useRef } from "react";

interface Step {
  text: string;
  action: () => void;
  wait: number;
}

export default function AutoTour({ onSkip }: { onSkip: () => void }) {
  const [subtitle, setSubtitle] = useState("");
  const [visible, setVisible] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const onSkipRef = useRef(onSkip);
  onSkipRef.current = onSkip;

  useEffect(() => {
    const steps: Step[] = [
      {
        text: "Welcome to AI Trading Arena · 3 autonomous AI agents battle on live BNB Chain market data — no human intervention, pure algorithmic combat",
        action: () => scrollToTop(),
        wait: 4000,
      },
      {
        text: "Professor Alpha: the disciplined quant. Analyzes RSI, MACD, and Bollinger Bands with mathematical precision. No emotion, just numbers",
        action: () => scrollTo(".grid"),
        wait: 4000,
      },
      {
        text: "Madame Contrarian: the fearless rebel. She buys when the crowd panics and sells when they celebrate — pure Fear & Greed inversion strategy",
        action: () => {},
        wait: 3500,
      },
      {
        text: "Deep Blue: the whale tracker. Monitors on-chain volume anomalies and follows smart money flows across BNB Chain",
        action: () => {},
        wait: 3500,
      },
      {
        text: "Click any agent card to open the full detail view — complete trade journal with every entry and exit logged transparently",
        action: () => clickAgentCard(0),
        wait: 5000,
      },
      {
        text: "Total return, Sharpe ratio, win rate, max drawdown, and every individual trade — date, price, value, profit and loss",
        action: () => {},
        wait: 5000,
      },
      {
        text: "Close the detail panel. Now the Arena Leaderboard — ELO ratings, agents compete in pairwise matchups like chess grandmasters",
        action: () => closeModal(),
        wait: 4000,
      },
      {
        text: "ELO rankings with win/loss records and Sharpe ratios — crowning the undisputed algorithmic champion of the arena",
        action: () => scrollTo("section:last-of-type"),
        wait: 4500,
      },
      {
        text: "Toggle the backtest window: watch strategies re-optimize in real-time across 30, 60, 90, or 180 days of market history",
        action: () => clickButton("60d"),
        wait: 5000,
      },
      {
        text: "Now extend to 180 days — see how each agent performs across full market cycles, from bull runs to bear winters",
        action: () => clickButton("180d"),
        wait: 5000,
      },
      {
        text: "Live equity curves with buy/sell markers for every agent. Watch capital grow — or shrink — in real-time simulation",
        action: () => scrollTo(".recharts-wrapper"),
        wait: 4500,
      },
      {
        text: "Live Binance price feed updates every 10 seconds. Fear & Greed Index tracks market sentiment in real-time",
        action: () => scrollToTop(),
        wait: 4000,
      },
      {
        text: "AI Trading Arena — turning quantitative strategy into a spectator sport. Built on BNB Chain with CoinMarketCap and Trust Wallet",
        action: () => {},
        wait: 5000,
      },
    ];

    let cancelled = false;
    let idx = 0;

    const run = () => {
      if (cancelled || idx >= steps.length) {
        setVisible(false);
        setTimeout(() => onSkipRef.current(), 600);
        return;
      }
      setStepIdx(idx);
      setVisible(false);
      setTimeout(() => {
        if (cancelled) return;
        const step = steps[idx];
        setSubtitle(step.text);
        step.action();
        setVisible(true);
        setTimeout(() => {
          idx++;
          run();
        }, step.wait);
      }, 350);
    };

    const t = setTimeout(run, 2000);
    return () => { cancelled = true; clearTimeout(t); };
  }, []); // empty deps — never restart on re-render

  return (
    <>
      {/* Subtitle — no background box, just text with shadow */}
      <div className={`fixed bottom-10 left-1/2 -translate-x-1/2 z-[200] transition-all duration-400 pointer-events-none ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      }`}>
        <div className="text-white text-2xl font-bold text-center max-w-4xl leading-relaxed"
          style={{ textShadow: "0 2px 12px rgba(0,0,0,0.9), 0 0 40px rgba(0,0,0,0.7)" }}>
          {subtitle}
        </div>
      </div>
      {/* Skip + Progress */}
      <div className="fixed top-4 right-4 z-[200] flex items-center gap-3">
        <span className="text-xs text-slate-400 bg-black/60 px-2 py-1 rounded-full">
          {stepIdx + 1}/13
        </span>
        <button
          onClick={onSkipRef.current}
          className="bg-white/10 hover:bg-white/20 text-white text-xs px-3 py-1.5 rounded-full transition-colors backdrop-blur"
        >
          Skip Tour →
        </button>
      </div>
    </>
  );
}

function scrollToTop() { window.scrollTo({ top: 0, behavior: "smooth" }); }
function scrollTo(sel: string) {
  try { document.querySelector(sel)?.scrollIntoView({ behavior: "smooth", block: "center" }); } catch {}
}
function clickAgentCard(idx: number) {
  try {
    const cards = document.querySelectorAll('[class*="cursor-pointer"]');
    const agentCards = Array.from(cards).filter(c => c.querySelector('.font-bold'));
    if (agentCards[idx]) (agentCards[idx] as HTMLElement).click();
  } catch {}
}
function closeModal() {
  try {
    document.querySelectorAll('button').forEach(b => {
      if (b.textContent?.toLowerCase().includes('close')) b.click();
    });
  } catch {}
}
function clickButton(label: string) {
  try {
    document.querySelectorAll('button').forEach(b => {
      if (b.textContent?.trim() === label) b.click();
    });
  } catch {}
}
