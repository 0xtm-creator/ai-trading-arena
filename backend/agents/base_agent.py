"""
Base agent class + shared signal types.
"""
from dataclasses import dataclass, field
from enum import Enum
from typing import Optional


class SignalType(str, Enum):
    BUY = "BUY"
    SELL = "SELL"
    HOLD = "HOLD"


@dataclass
class TradeSignal:
    agent_name: str
    agent_emoji: str
    signal: SignalType
    confidence: float  # 0.0 - 1.0
    reasoning: str      # human-readable "thought process"
    entry_price: Optional[float] = None
    stop_loss: Optional[float] = None
    take_profit: Optional[float] = None

    def __post_init__(self):
        # clamp confidence
        self.confidence = max(0.0, min(1.0, self.confidence))


class BaseAgent:
    """Abstract trading agent — all agents inherit from this."""

    name: str = "base"
    emoji: str = "🤖"
    description: str = ""

    def analyze(self, snapshot: "MarketSnapshot") -> TradeSignal:
        raise NotImplementedError

    @property
    def persona(self) -> dict:
        return {
            "name": self.name,
            "emoji": self.emoji,
            "description": self.description,
        }
