"""
Whale Tracker Agent — follows the smart money.
Personality: street-smart, connected, tracks whale wallets and large flows.
Uses CMC trending data + volume anomaly detection.
"""
import numpy as np
from .base_agent import BaseAgent, TradeSignal, SignalType


class WhaleAgent(BaseAgent):
    name = "Deep Blue"
    emoji = "🐋"
    description = "Shadowy on-chain detective. Tracks whale movements, volume anomalies, and exchange flows. If the big fish are accumulating, so is he."

    # Configurable parameters
    volume_spike_threshold: float = 1.6
    stop_loss_pct: float = 4.0
    take_profit_pct: float = 8.0

    def analyze(self, snapshot: "MarketSnapshot") -> TradeSignal:
        prices = [p.price for p in snapshot.price_history]
        volumes = [p.volume_24h for p in snapshot.price_history] if snapshot.price_history else []
        current = snapshot.current_price

        reasons: list[str] = []

        # ── Volume anomaly detection ──
        volume_spike = False
        accumulation = False
        distribution = False

        if len(volumes) >= 14:
            avg_vol = np.mean(volumes[-14:-1])  # exclude today
            today_vol = volumes[-1]
            vol_ratio = today_vol / avg_vol if avg_vol > 0 else 1.0

            if vol_ratio > self.volume_spike_threshold:
                volume_spike = True
                reasons.append(f"Volume spike {vol_ratio:.1f}x normal")

                # Price up + volume spike = whale accumulation likely
                if len(prices) >= 2 and prices[-1] > prices[-2]:
                    accumulation = True
                    reasons.append("Price rising on massive volume — whales accumulating")
                # Price down + volume spike = whale distribution
                elif len(prices) >= 2 and prices[-1] < prices[-2]:
                    distribution = True
                    reasons.append("Price dropping on massive volume — whales distributing")
            elif vol_ratio > 1.5:
                reasons.append(f"Above-average volume ({vol_ratio:.1f}x)")
                volume_spike = True
                if len(prices) >= 2 and prices[-1] > prices[-2]:
                    accumulation = True
                elif len(prices) >= 2 and prices[-1] < prices[-2]:
                    distribution = True

        # ── Trend strength (consecutive days) ──
        streak = self._consecutive_direction(prices)

        # ── Price-vol divergence ──
        # Falling price + declining volume = selling exhaustion → bullish
        if len(prices) >= 14 and len(volumes) >= 14:
            price_change_14d = (prices[-1] - prices[-14]) / prices[-14] * 100
            vol_change_14d = (volumes[-1] - np.mean(volumes[-14:-1])) / np.mean(volumes[-14:-1]) * 100

            if price_change_14d < -10 and vol_change_14d < -20:
                reasons.append("Price falling but volume drying up — seller exhaustion possible")

        # ── Decision logic ──
        if accumulation and len(prices) >= 2:
            signal = SignalType.BUY
            confidence = 0.65 + (len([r for r in reasons if "accumulat" in r.lower() or "exhaustion" in r.lower()]) * 0.15)
        elif distribution and len(prices) >= 2:
            signal = SignalType.SELL
            confidence = 0.65 + (len([r for r in reasons if "distribut" in r.lower()]) * 0.15)
        elif streak >= 5:  # strong uptrend
            signal = SignalType.BUY
            confidence = 0.55
            reasons.append(f"{streak} consecutive up days — trend is your friend")
        elif streak <= -4:
            signal = SignalType.SELL
            confidence = 0.55
            reasons.append(f"{abs(streak)} consecutive down days — following momentum down")
        elif volume_spike:
            signal = SignalType.BUY if accumulation else SignalType.HOLD
            confidence = 0.4
            if not reasons:
                reasons.append("Volume anomaly detected, but signal mixed — holding")
        else:
            signal = SignalType.HOLD
            confidence = 0.3
            reasons.append("No whale activity detected. Waiting for the big fish to make a move.")

        confidence = round(min(confidence, 0.95), 2)

        entry = current
        sl = round(entry * (1 - self.stop_loss_pct / 100), 4) if signal == SignalType.BUY else None
        tp = round(entry * (1 + self.take_profit_pct / 100), 4) if signal == SignalType.BUY else None

        return TradeSignal(
            agent_name=self.name,
            agent_emoji=self.emoji,
            signal=signal,
            confidence=confidence,
            reasoning=" | ".join(reasons) if reasons else "Monitoring on-chain flows...",
            entry_price=entry,
            stop_loss=sl,
            take_profit=tp,
        )

    @staticmethod
    def _consecutive_direction(prices: list[float]) -> int:
        """Return positive count for consecutive up days, negative for down."""
        if len(prices) < 2:
            return 0
        count = 0
        for i in range(len(prices) - 1, 0, -1):
            if prices[i] > prices[i - 1]:
                if count < 0:
                    break
                count += 1
            elif prices[i] < prices[i - 1]:
                if count > 0:
                    break
                count -= 1
            else:
                break
        return count
