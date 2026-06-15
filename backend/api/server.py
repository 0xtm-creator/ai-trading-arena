"""
FastAPI server — serves agent analysis, backtest results, arena rankings.
"""
import os
import time
from typing import Optional

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from ..data.cmc_client import CMCClient, MarketSnapshot
from ..data.binance_client import get_binance_snapshot
from ..data.mock_data import get_mock_snapshot, generate_price_history
from ..agents.technical_agent import TechnicalAgent
from ..agents.contrarian_agent import ContrarianAgent
from ..agents.whale_agent import WhaleAgent
from ..engine.backtest import run_backtest, Trade
from ..engine.elo import rank_agents
from ..commentary.commentator import generate_commentary
from ..data.mock_data import generate_price_history as gen_history

app = FastAPI(title="AI Trading Arena", version="0.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

USE_MOCK = os.getenv("USE_MOCK_DATA", "1") == "1"
cmc = CMCClient()


def _make_agents(configs: Optional[dict] = None):
    """Create agents with optional parameter overrides."""
    cfgs = configs or {}
    agents = []
    for cls, key in [(TechnicalAgent, "technical"), (ContrarianAgent, "contrarian"), (WhaleAgent, "whale")]:
        agent = cls()
        if key in cfgs:
            for k, v in cfgs[key].items():
                if hasattr(agent, k):
                    setattr(agent, k, v)
        agents.append(agent)
    return agents


def _get_snapshot(symbol: str, count: int = 90) -> "MarketSnapshot":
    """Get market snapshot: CMC → Binance → Mock fallback chain."""
    if not USE_MOCK:
        try:
            snap = cmc.get_quote(symbol)
            snap.fear_greed_index = cmc.get_fear_greed_index()
            snap.price_history = cmc.get_price_history(symbol, count=count)
            return snap
        except Exception:
            pass
        try:
            return get_binance_snapshot(symbol)
        except Exception:
            pass
    return get_mock_snapshot(symbol, count=count)


# ── Response models ──

class SignalResponse(BaseModel):
    agent_name: str
    agent_emoji: str
    signal: str
    confidence: float
    reasoning: str
    entry_price: Optional[float]
    stop_loss: Optional[float]
    take_profit: Optional[float]


class TradeDetail(BaseModel):
    day: int
    date: str
    action: str
    price: float
    amount: float
    value: float
    confidence: float
    reasoning: str
    pnl: Optional[float] = None


class AgentDetailResponse(BaseModel):
    name: str
    emoji: str
    description: str
    strategy: str
    parameters: dict
    backtest: dict
    trades: list[TradeDetail]
    equity_curve: list[float]


class ArenaResponse(BaseModel):
    symbol: str
    current_price: float
    fear_greed_index: int
    timestamp: int
    signals: list[dict]
    rankings: list[dict]
    commentary: str


# ── Routes ──

@app.get("/api/health")
async def health():
    return {"status": "ok", "arena": "AI Trading Arena", "version": "0.2.0"}


@app.get("/api/signals")
async def get_signals(symbol: str = "BNB"):
    """Get live signals from all three agents."""
    snapshot = _get_snapshot(symbol)
    agents = _make_agents()
    signals = []
    for agent in agents:
        sig = agent.analyze(snapshot)
        signals.append({
            "agent_name": sig.agent_name,
            "agent_emoji": sig.agent_emoji,
            "signal": sig.signal.value,
            "confidence": sig.confidence,
            "reasoning": sig.reasoning,
            "entry_price": sig.entry_price,
            "stop_loss": sig.stop_loss,
            "take_profit": sig.take_profit,
        })
    return {
        "symbol": symbol,
        "current_price": snapshot.current_price,
        "fear_greed_index": snapshot.fear_greed_index,
        "signals": signals,
    }


@app.get("/api/arena")
async def get_arena(symbol: str = "BNB", count: int = 90, configs: str = None):
    """Full arena mode: signals + backtest + ELO rankings + commentary."""
    import json
    cfg = json.loads(configs) if configs else None

    snapshot = _get_snapshot(symbol, count=count)
    price_history = snapshot.price_history
    agents = _make_agents(cfg)

    signals = []
    for agent in agents:
        sig = agent.analyze(snapshot)
        signals.append({
            "agent_name": sig.agent_name,
            "agent_emoji": sig.agent_emoji,
            "signal": sig.signal.value,
            "confidence": sig.confidence,
            "reasoning": sig.reasoning,
            "entry_price": sig.entry_price,
            "stop_loss": sig.stop_loss,
            "take_profit": sig.take_profit,
        })

    backtest_results = []
    for agent in agents:
        bt = run_backtest(agent, price_history)
        backtest_results.append({
            "name": bt.agent_name,
            "emoji": bt.agent_emoji,
            "total_return_pct": bt.total_return_pct,
            "sharpe_ratio": bt.sharpe_ratio,
            "max_drawdown_pct": bt.max_drawdown_pct,
            "win_rate": bt.win_rate,
            "total_trades": bt.total_trades,
            "equity_curve": bt.equity_curve[-100:],
            "trades": [{"day": t.day, "action": t.action, "price": t.price} for t in bt.trades],
        })

    rankings = rank_agents(backtest_results)
    commentary = await generate_commentary(rankings)

    return {
        "symbol": symbol,
        "current_price": snapshot.current_price,
        "fear_greed_index": snapshot.fear_greed_index,
        "timestamp": int(time.time()),
        "signals": signals,
        "rankings": rankings,
        "commentary": commentary,
    }


@app.get("/api/agent/{agent_name}")
async def get_agent_detail(agent_name: str, symbol: str = "BNB", count: int = 90):
    """Get detailed info for one agent: trades, parameters, equity curve."""
    from datetime import datetime, timedelta

    snapshot = _get_snapshot(symbol, count=count)
    price_history = snapshot.price_history
    agents = _make_agents()
    agent = next((a for a in agents if a.name == agent_name), None)
    if not agent:
        return {"error": "Agent not found"}, 404

    bt = run_backtest(agent, price_history)

    # Build trade details with timestamps and amounts
    # Base date = count days ago from today (aligns with price history)
    base_date = datetime.now() - timedelta(days=count)
    capital = 10000.0
    trades_detail = []
    position = 0.0
    in_position = False
    entry_price = 0.0
    entry_amount = 0.0
    entry_day = 0

    for t in bt.trades:
        trade_date = base_date + timedelta(days=t.day)

        if t.action == "BUY":
            amount = capital / t.price
            position = amount
            entry_price = t.price
            entry_amount = capital
            entry_day = t.day
            in_position = True
            capital = 0
            trades_detail.append(TradeDetail(
                day=t.day,
                date=trade_date.strftime("%Y-%m-%d"),
                action="BUY",
                price=t.price,
                amount=amount,
                value=entry_amount,
                confidence=t.confidence,
                reasoning=t.reasoning,
                pnl=None,
            ))
        elif t.action == "SELL" and in_position:
            sell_value = position * t.price
            pnl = sell_value - entry_amount
            pnl_pct = (pnl / entry_amount) * 100
            capital = sell_value
            trades_detail.append(TradeDetail(
                day=t.day,
                date=trade_date.strftime("%Y-%m-%d"),
                action="SELL",
                price=t.price,
                amount=position,
                value=sell_value,
                confidence=t.confidence,
                reasoning=t.reasoning,
                pnl=round(pnl_pct, 2),
            ))
            in_position = False

    # Parameters
    params = {}
    for attr in dir(agent):
        if not attr.startswith("_") and attr not in ("name", "emoji", "description", "analyze", "persona"):
            val = getattr(agent, attr)
            if not callable(val) and isinstance(val, (int, float, str, bool)):
                params[attr] = val

    return AgentDetailResponse(
        name=agent.name,
        emoji=agent.emoji,
        description=agent.description,
        strategy=(
            "RSI/MACD/Bollinger Bands quant" if agent.name == "Professor Alpha"
            else "Fear & Greed sentiment inverse" if agent.name == "Madame Contrarian"
            else "Whale flow & volume anomaly tracker"
        ),
        parameters=params,
        backtest={
            "total_return_pct": bt.total_return_pct,
            "sharpe_ratio": bt.sharpe_ratio,
            "max_drawdown_pct": bt.max_drawdown_pct,
            "win_rate": bt.win_rate,
            "total_trades": bt.total_trades,
        },
        trades=[t.model_dump() for t in trades_detail],
        equity_curve=bt.equity_curve,
    )


@app.get("/api/backtest")
async def get_backtest(symbol: str = "BNB", count: int = 90):
    snapshot = _get_snapshot(symbol)
    price_history = snapshot.price_history[:count] if len(snapshot.price_history) > count else snapshot.price_history
    agents = _make_agents()
    results = []
    for agent in agents:
        bt = run_backtest(agent, price_history)
        results.append({
            "name": bt.agent_name,
            "emoji": bt.agent_emoji,
            "total_return_pct": bt.total_return_pct,
            "sharpe_ratio": bt.sharpe_ratio,
            "max_drawdown_pct": bt.max_drawdown_pct,
            "win_rate": bt.win_rate,
            "total_trades": bt.total_trades,
            "equity_curve": bt.equity_curve,
            "trades": [
                {"day": t.day, "action": t.action, "price": t.price, "confidence": t.confidence}
                for t in bt.trades
            ],
        })
    return {"symbol": symbol, "results": results}


@app.get("/api/rankings")
async def get_rankings(symbol: str = "BNB"):
    snapshot = _get_snapshot(symbol)
    agents = _make_agents()
    backtest_results = []
    for agent in agents:
        bt = run_backtest(agent, snapshot.price_history)
        backtest_results.append({
            "name": bt.agent_name,
            "emoji": bt.agent_emoji,
            "total_return_pct": bt.total_return_pct,
            "sharpe_ratio": bt.sharpe_ratio,
            "max_drawdown_pct": bt.max_drawdown_pct,
            "win_rate": bt.win_rate,
            "total_trades": bt.total_trades,
            "equity_curve": bt.equity_curve[-100:],
        })
    return {"rankings": rank_agents(backtest_results)}
