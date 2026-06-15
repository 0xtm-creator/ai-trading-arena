"""
Technical Agent — classic quant: RSI, MACD, Bollinger Bands, SMA crossovers.
Personality: disciplined, data-driven, follows the rules.
"""
import numpy as np
from .base_agent import BaseAgent, TradeSignal, SignalType


class TechnicalAgent(BaseAgent):
    name = "Professor Alpha"
    emoji = "📐"
    description = "Quant veteran. Swears by RSI divergences, MACD crossovers, and mean reversion. Discipline is everything."

    # Configurable parameters
    rsi_oversold: int = 40
    rsi_overbought: int = 65
    stop_loss_pct: float = 2.0
    take_profit_pct: float = 5.0

    def analyze(self, snapshot: "MarketSnapshot") -> TradeSignal:
        prices = [p.price for p in snapshot.price_history]

        if len(prices) < 50:
            # Not enough data — HOLD
            return TradeSignal(
                agent_name=self.name,
                agent_emoji=self.emoji,
                signal=SignalType.HOLD,
                confidence=0.1,
                reasoning="Insufficient price history. Waiting for more data before making a move.",
            )

        # ── Compute indicators ──
        rsi = self._calc_rsi(prices, period=14)
        macd, macd_signal, macd_hist = self._calc_macd(prices)
        bb_upper, bb_mid, bb_lower = self._calc_bollinger(prices, period=20)
        sma_20 = np.mean(prices[-20:])
        sma_50 = np.mean(prices[-50:])
        current = prices[-1]

        # ── Score system: each signal votes BUY (+1), SELL (-1), HOLD (0) ──
        votes = []

        # RSI
        if rsi is not None:
            snapshot.rsi_14 = rsi
            if rsi < self.rsi_oversold:
                votes.append(("RSI oversold", 1.0))
            elif rsi < self.rsi_oversold + 10:
                votes.append(("RSI leaning oversold", 0.5))
            elif rsi > self.rsi_overbought:
                votes.append(("RSI overbought", -1.0))
            elif rsi > self.rsi_overbought - 15:
                votes.append(("RSI leaning overbought", -0.5))
            else:
                votes.append(("RSI neutral", 0.0))

        # MACD
        if macd is not None and macd_signal is not None:
            snapshot.macd = macd
            snapshot.macd_signal = macd_signal
            if macd > macd_signal and macd_hist and macd_hist > 0:
                votes.append(("MACD bullish crossover", 0.8))
            elif macd < macd_signal and macd_hist and macd_hist < 0:
                votes.append(("MACD bearish crossover", -0.8))
            else:
                votes.append(("MACD flat", 0.0))

        # Bollinger Bands
        if bb_upper is not None and bb_lower is not None:
            snapshot.bb_upper = bb_upper
            snapshot.bb_lower = bb_lower
            if current <= bb_lower * 1.02:
                votes.append(("Price at lower Bollinger band — bounce expected", 1.2))
            elif current >= bb_upper * 0.98:
                votes.append(("Price at upper Bollinger band — pullback likely", -1.2))

        # SMA crossover
        snapshot.sma_20 = sma_20
        snapshot.sma_50 = sma_50
        if sma_20 > sma_50:
            votes.append(("Golden cross (20-SMA above 50-SMA)", 0.6))
        else:
            votes.append(("Death cross (20-SMA below 50-SMA)", -0.6))

        # ── Aggregate ──
        total_score = sum(v[1] for v in votes)
        max_score = sum(abs(v[1]) for v in votes) or 1
        confidence = min(abs(total_score) / max_score, 1.0)

        # Build reasoning
        parts = [f"{label}: {score:+.1f}" for label, score in votes]
        reasoning_lines = " | ".join(parts)

        if total_score >= 0.8:
            signal = SignalType.BUY
        elif total_score <= -0.8:
            signal = SignalType.SELL
        else:
            signal = SignalType.HOLD

        entry = current
        sl = round(current * (1 - self.stop_loss_pct / 100), 4) if signal == SignalType.BUY else None
        tp = round(current * (1 + self.take_profit_pct / 100), 4) if signal == SignalType.BUY else None

        return TradeSignal(
            agent_name=self.name,
            agent_emoji=self.emoji,
            signal=signal,
            confidence=confidence,
            reasoning=reasoning_lines,
            entry_price=entry,
            stop_loss=sl,
            take_profit=tp,
        )

    # ── Technical indicator helpers ──

    @staticmethod
    def _calc_rsi(prices: list[float], period: int = 14) -> float | None:
        if len(prices) < period + 1:
            return None
        diffs = np.diff(prices[-period - 1:])
        gains = np.maximum(diffs, 0)
        losses = np.abs(np.minimum(diffs, 0))
        avg_gain = np.mean(gains)
        avg_loss = np.mean(losses)
        if avg_loss == 0:
            return 100.0
        rs = avg_gain / avg_loss
        return 100.0 - (100.0 / (1.0 + rs))

    @staticmethod
    def _calc_macd(prices: list[float], fast: int = 12, slow: int = 26, sig: int = 9):
        if len(prices) < slow + sig:
            return None, None, None
        closes = np.array(prices)
        ema_fast = TechnicalAgent._ema(closes, fast)
        ema_slow = TechnicalAgent._ema(closes, slow)
        macd_line = ema_fast - ema_slow
        macd_signal_line = TechnicalAgent._ema(macd_line.tolist(), sig)
        hist = macd_line[-1] - macd_signal_line[-1]
        return float(macd_line[-1]), float(macd_signal_line[-1]), float(hist)

    @staticmethod
    def _calc_bollinger(prices: list[float], period: int = 20, std_dev: float = 2.0):
        if len(prices) < period:
            return None, None, None
        window = np.array(prices[-period:])
        mid = np.mean(window)
        std = np.std(window)
        return float(mid + std_dev * std), float(mid), float(mid - std_dev * std)

    @staticmethod
    def _ema(data: np.ndarray | list, period: int) -> np.ndarray:
        data = np.asarray(data, dtype=float)
        alpha = 2.0 / (period + 1.0)
        result = np.zeros_like(data)
        result[0] = data[0]
        for i in range(1, len(data)):
            result[i] = alpha * data[i] + (1 - alpha) * result[i - 1]
        return result
