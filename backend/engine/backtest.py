"""
Backtest engine — simulates each agent's strategy over historical price data.
Returns PnL, Sharpe ratio, max drawdown, and trade log.
"""
from dataclasses import dataclass, field
from typing import Optional
import numpy as np

from ..data.cmc_client import MarketSnapshot, PricePoint
from ..agents.base_agent import BaseAgent, TradeSignal, SignalType


@dataclass
class Trade:
    day: int
    action: str  # BUY / SELL
    price: float
    confidence: float
    reasoning: str


@dataclass
class BacktestResult:
    agent_name: str
    agent_emoji: str
    total_return_pct: float
    sharpe_ratio: float
    max_drawdown_pct: float
    win_rate: float
    total_trades: int
    trades: list[Trade] = field(default_factory=list)
    equity_curve: list[float] = field(default_factory=list)


def run_backtest(
    agent: BaseAgent,
    price_history: list[PricePoint],
    initial_capital: float = 10_000,
    commission_pct: float = 0.1,
    fear_greed_sample: int = 50,
) -> BacktestResult:
    """
    Walk through price_history day by day.
    Agent sees a MarketSnapshot up to that day and decides.
    Simulate simple long-only: BUY → all in, SELL → all out.
    """
    if len(price_history) < 20:
        return BacktestResult(
            agent_name=agent.name,
            agent_emoji=agent.emoji,
            total_return_pct=0,
            sharpe_ratio=0,
            max_drawdown_pct=0,
            win_rate=0,
            total_trades=0,
        )

    capital = initial_capital
    position = 0.0  # units held
    in_position = False

    trades: list[Trade] = []
    equity_curve: list[float] = []
    daily_returns: list[float] = []
    peak = initial_capital

    for i in range(20, len(price_history)):
        # Build snapshot up to day i
        window = price_history[:i + 1]
        current = window[-1].price

        # Simulated fear & greed: inverse correlation with price change
        if i >= 2:
            recent_change = (window[-1].price - window[-2].price) / window[-2].price * 100
            fg = 50 - recent_change * 5  # price up → greed down? No, greed up when price up
            # Actually: greed = 50 + price_change * 5, fear when dropping
            fg = 50 + recent_change * 5
            fg = max(0, min(100, int(fg)))
        else:
            fg = 50

        snapshot = MarketSnapshot(
            symbol="BNB",
            current_price=current,
            price_history=[PricePoint(
                timestamp=p.timestamp, price=p.price,
                volume_24h=p.volume_24h, market_cap=p.market_cap,
                percent_change_24h=p.percent_change_24h,
            ) for p in window],
            fear_greed_index=fg,
        )

        # Agent decides
        signal = agent.analyze(snapshot)
        trade_today = None

        if signal.signal == SignalType.BUY and not in_position:
            # Buy: allocate 100%
            gross = capital * (1 - commission_pct / 100)
            position = gross / current
            capital = 0.0
            in_position = True
            trade_today = Trade(
                day=i, action="BUY", price=current,
                confidence=signal.confidence, reasoning=signal.reasoning,
            )

        elif signal.signal == SignalType.SELL and in_position:
            # Sell: close position
            gross = position * current * (1 - commission_pct / 100)
            capital = gross
            position = 0.0
            in_position = False
            trade_today = Trade(
                day=i, action="SELL", price=current,
                confidence=signal.confidence, reasoning=signal.reasoning,
            )

        if trade_today:
            trades.append(trade_today)

        # Mark to market
        mtm_value = capital + (position * current if in_position else 0)
        equity_curve.append(mtm_value)

        if i > 20:
            prev = equity_curve[-2]
            if prev > 0:
                daily_returns.append((mtm_value - prev) / prev)

        peak = max(peak, mtm_value)
        if i % 20 == 0:  # recalc peak for drawdown
            pass

    # Close any open position at the end
    final_value = capital + (position * price_history[-1].price if in_position else 0)
    total_return = (final_value - initial_capital) / initial_capital * 100

    # Sharpe ratio (annualized, assume 365 trading days)
    if len(daily_returns) > 1 and np.std(daily_returns) > 0:
        sharpe = (np.mean(daily_returns) / np.std(daily_returns)) * np.sqrt(365)
    else:
        sharpe = 0.0

    # Max drawdown
    peak_val = initial_capital
    max_dd = 0.0
    for val in equity_curve:
        if val > peak_val:
            peak_val = val
        dd = (peak_val - val) / peak_val * 100
        max_dd = max(max_dd, dd)

    # Win rate
    wins = 0
    for j in range(0, len(trades) - 1, 2):
        if j + 1 < len(trades):
            buy = trades[j]
            sell = trades[j + 1]
            if sell.price > buy.price:
                wins += 1
    total_round_trips = len(trades) // 2
    win_rate = wins / total_round_trips * 100 if total_round_trips > 0 else 0

    return BacktestResult(
        agent_name=agent.name,
        agent_emoji=agent.emoji,
        total_return_pct=round(total_return, 2),
        sharpe_ratio=round(sharpe, 3),
        max_drawdown_pct=round(max_dd, 2),
        win_rate=round(win_rate, 1),
        total_trades=len(trades),
        trades=trades,
        equity_curve=equity_curve,
    )
