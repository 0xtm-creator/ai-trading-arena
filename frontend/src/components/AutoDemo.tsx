"use client";

import { useEffect, useState, useRef } from "react";

export default function AutoDemo({ onComplete }: { onComplete: () => void }) {
  const [subtitle, setSubtitle] = useState("");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const scrollTo = (selector: string) => {
      const el = document.querySelector(selector) as HTMLElement | null;
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    };

    const clickFirstCard = () => {
      const cards = document.querySelectorAll('.cursor-pointer');
      const card = cards[0] as HTMLElement | undefined;
      if (card) card.click();
    };

    const closeModal = () => {
      const btns = document.querySelectorAll('button');
      btns.forEach((b) => {
        if (b.textContent?.includes('Close')) (b as HTMLElement).click();
      });
    };

    const clickDayButton = (label: string) => {
      const btns = document.querySelectorAll('button');
      btns.forEach((b) => {
        if (b.textContent === label) (b as HTMLElement).click();
      });
    };

    const changeCoin = (value: string) => {
      const select = document.querySelector('select') as HTMLSelectElement | null;
      if (select) {
        select.value = value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    };

    const steps: Array<{ text: string; fn: () => void; dur: number }> = [
      { text: "Welcome to AI Trading Arena", fn: () => {}, dur: 2000 },
      { text: "Three AI agents with unique personalities battle on real market data", fn: () => {}, dur: 2500 },
      { text: "Professor Alpha — disciplined quant. RSI, MACD, Bollinger Bands", fn: () => scrollTo('.grid'), dur: 3500 },
      { text: "Madame Contrarian — buys when others panic. Fear & Greed inversion", fn: () => {}, dur: 3000 },
      { text: "Deep Blue — whale tracker. Follows the smart money on-chain", fn: () => {}, dur: 3000 },
      { text: "Click any agent card to see full trade history with PnL", fn: () => clickFirstCard(), dur: 3500 },
      { text: "Every trade logged — date, amount, value, profit and loss", fn: () => {}, dur: 3000 },
      { text: "Adjust parameters live — RSI thresholds, stop loss, take profit", fn: () => closeModal(), dur: 3500 },
      { text: "ELO rankings — agents compete in pairwise matchups over backtests", fn: () => scrollTo('section'), dur: 3500 },
      { text: "Switch between 30, 60, 90, or 180-day backtest periods", fn: () => clickDayButton('60d'), dur: 3000 },
      { text: "Equity curves with buy and sell markers for every agent", fn: () => scrollTo('.recharts-wrapper'), dur: 3500 },
      { text: "Six coins supported — BNB, BTC, ETH, SOL, XRP, DOGE", fn: () => changeCoin('BTC'), dur: 3000 },
      { text: "Live Binance price updated every 10 seconds", fn: () => {}, dur: 2500 },
      { text: "Built with BNB Chain, CoinMarketCap and Trust Wallet Agent Kit", fn: () => window.scrollTo({ top: 0, behavior: "smooth" }), dur: 3500 },
      { text: "AI Trading Arena — turning strategy into a spectator sport. Thank you.", fn: () => {}, dur: 4000 },
    ];

    let cancelled = false;
    let currentIdx = 0;

    const runNext = () => {
      if (cancelled || currentIdx >= steps.length) {
        setVisible(false);
        setTimeout(() => onComplete(), 500);
        return;
      }

      // Fade out
      setVisible(false);

      setTimeout(() => {
        if (cancelled) return;
        const step = steps[currentIdx];
        setSubtitle(step.text);
        step.fn();
        setVisible(true);

        setTimeout(() => {
          if (cancelled) return;
          currentIdx++;
          runNext();
        }, step.dur);
      }, 400);
    };

    const startTimeout = setTimeout(runNext, 1000);

    return () => {
      cancelled = true;
      clearTimeout(startTimeout);
    };
  }, [onComplete]);

  return (
    <>
      {/* Subtitle overlay */}
      <div
        className={`fixed bottom-12 left-1/2 -translate-x-1/2 z-[100] transition-all duration-400 ${
          visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
        }`}
      >
        <div className="bg-black/85 backdrop-blur-md text-white px-8 py-4 rounded-2xl text-2xl font-semibold text-center max-w-3xl shadow-2xl border border-white/10">
          {subtitle}
        </div>
      </div>

      {/* Top-right indicator */}
      <div className="fixed top-4 right-4 z-[100] bg-arena-gold/90 text-black text-xs px-3 py-1.5 rounded-full font-bold animate-pulse">
        🎬 AUTO DEMO
      </div>
    </>
  );
}
