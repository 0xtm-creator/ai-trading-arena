"""
Contrarian Agent — inverses the crowd.
Personality: bold, anti-herd, buys when others panic.
Uses Fear & Greed Index + sentiment extremes.
"""
from .base_agent import BaseAgent, TradeSignal, SignalType


class ContrarianAgent(BaseAgent):
    name = "Madame Contrarian"
    emoji = "🦊"
    description = "Buys blood in the streets. When the crowd panics, she loads up. When euphoria peaks, she walks away."

    # Configurable parameters
    fear_buy_threshold: int = 45
    greed_sell_threshold: int = 65
    stop_loss_pct: float = 5.0
    take_profit_pct: float = 10.0

    def analyze(self, snapshot: "MarketSnapshot") -> TradeSignal:
        fear_greed = snapshot.fear_greed_index
        change_24h = snapshot.percent_change_24h

        # ── Fear & Greed logic: inverted ──
        # 0-25 Extreme Fear → BUY (others are panic-selling)
        # 25-40 Fear → BUY (good entry point)
        # 40-60 Neutral → HOLD
        # 60-80 Greed → CAUTIOUS (trim position)
        # 80-100 Extreme Greed → SELL (bubble territory)

        if fear_greed <= (self.fear_buy_threshold - 15):
            signal = SignalType.BUY
            confidence = 0.85 + ((self.fear_buy_threshold - 15) - fear_greed) / 100
            reasoning = f"Extreme Fear ({fear_greed}/100). Blood in the streets — this is where fortunes are made."
        elif fear_greed <= self.fear_buy_threshold:
            signal = SignalType.BUY
            confidence = 0.60 + (self.fear_buy_threshold - fear_greed) / 60
            reasoning = f"Fear zone ({fear_greed}/100). Market is overly pessimistic. Accumulating at discount."
        elif fear_greed <= (self.fear_buy_threshold + 15):
            signal = SignalType.HOLD
            confidence = 0.3
            reasoning = f"Neutral territory ({fear_greed}/100). No extreme sentiment to exploit. Waiting."
        elif fear_greed <= self.greed_sell_threshold:
            signal = SignalType.HOLD
            confidence = 0.5
            reasoning = f"Greed creeping in ({fear_greed}/100). Getting wary but no clear exit signal yet."
            if change_24h > 15:
                signal = SignalType.SELL
                confidence = 0.65
                reasoning += f" Combined with {change_24h:+.1f}% 24h move — taking chips off the table."
        else:
            signal = SignalType.SELL
            confidence = 0.75 + (fear_greed - self.greed_sell_threshold) / 80
            reasoning = f"Extreme Greed ({fear_greed}/100). Everyone is euphoric — time to exit before the stampede."

        # Recent price swing adjustment
        if change_24h <= -15:
            if signal == SignalType.HOLD:
                signal = SignalType.BUY
                confidence = 0.7
                reasoning += f" {change_24h:+.1f}% 24h crash — classic overreaction."
            elif signal == SignalType.BUY:
                confidence = min(confidence + 0.1, 1.0)
                reasoning += f" {change_24h:+.1f}% panic dip strengthens the case."

        confidence = round(min(confidence, 1.0), 2)

        entry = snapshot.current_price
        sl = round(entry * (1 - self.stop_loss_pct / 100), 4) if signal == SignalType.BUY else None
        tp = round(entry * (1 + self.take_profit_pct / 100), 4) if signal == SignalType.BUY else None

        return TradeSignal(
            agent_name=self.name,
            agent_emoji=self.emoji,
            signal=signal,
            confidence=confidence,
            reasoning=reasoning,
            entry_price=entry,
            stop_loss=sl,
            take_profit=tp,
        )
