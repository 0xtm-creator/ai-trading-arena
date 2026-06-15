"""
AI Commentator — generates fight-night style commentary on agent performance.
Uses OpenAI-compatible API (can swap to DeepSeek).
"""
import os
import json
from typing import Optional

import httpx
from dotenv import load_dotenv

load_dotenv()

# Supports OpenAI, DeepSeek, or any compatible endpoint
LLM_BASE = os.getenv("LLM_BASE_URL", "https://api.openai.com/v1")
LLM_API_KEY = os.getenv("OPENAI_API_KEY", os.getenv("DEEPSEEK_API_KEY", ""))
LLM_MODEL = os.getenv("LLM_MODEL", "gpt-4o-mini")  # cheap & fast for commentary


COMMENTARY_PROMPT = """You are "The Voice" — a charismatic fight-night announcer for an AI trading agent arena.

Three AI agents just competed over historical price data. Each has a unique personality:
- 📐 Professor Alpha: classic quant, relies on RSI/MACD/Bollinger Bands.
- 🦊 Madame Contrarian: inverses the crowd, uses Fear & Greed Index.
- 🐋 Deep Blue: tracks whale wallets and volume anomalies.

Here are the results (JSON):

{results_json}

Write a 3-4 sentence fight-night commentary in English. Be dramatic, entertaining, and highlight the winner's key move and the loser's mistake.
Use the agent names and emojis. Sound like a sports commentator, not a financial analyst.

Return ONLY the commentary text, no markdown, no JSON wrapper."""


async def generate_commentary(results: list[dict]) -> str:
    """
    Given ranked results, generate AI commentary.
    Falls back to template-based commentary if LLM is unavailable.
    """
    if not LLM_API_KEY:
        return _fallback_commentary(results)

    try:
        results_for_llm = []
        for r in results:
            results_for_llm.append({
                "rank": r["rank"],
                "name": r["name"],
                "emoji": r["emoji"],
                "return_pct": r["total_return_pct"],
                "sharpe_ratio": r["sharpe_ratio"],
                "win_rate_pct": r["win_rate"],
                "max_drawdown_pct": r["max_drawdown_pct"],
                "elo_rating": r["elo_rating"],
            })

        prompt = COMMENTARY_PROMPT.format(results_json=json.dumps(results_for_llm, indent=2))

        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                f"{LLM_BASE}/chat/completions",
                headers={
                    "Authorization": f"Bearer {LLM_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": LLM_MODEL,
                    "messages": [{"role": "user", "content": prompt}],
                    "max_tokens": 300,
                    "temperature": 0.9,
                },
            )
            resp.raise_for_status()
            data = resp.json()
            return data["choices"][0]["message"]["content"].strip()
    except Exception:
        return _fallback_commentary(results)


def generate_per_round_commentary(round_results: list[dict]) -> str:
    """Commentary for a single round of agent matchup (no LLM, fast template)."""
    return _fallback_commentary(round_results)


def _fallback_commentary(results: list[dict]) -> str:
    """Template-based commentary when no LLM available."""
    if not results or len(results) < 2:
        return "The arena is quiet... agents are calibrating their models."

    first = results[0]
    last = results[-1]

    lines = [
        f"🥇 {first['emoji']} **{first['name']}** takes the crown with {first['total_return_pct']:+.1f}% return "
        f"and an ELO rating of {first['elo_rating']:.0f}! Clinical execution."
    ]

    # Highlight biggest gap
    gap = first["total_return_pct"] - last["total_return_pct"]
    if gap > 5:
        lines.append(
            f"The {last['emoji']} {last['name']} lagged {gap:.1f}% behind — "
            f"a {last['max_drawdown_pct']:.1f}% drawdown tells the story of mistimed entries."
        )
    elif gap > 0:
        lines.append(
            f"{last['emoji']} {last['name']} kept it close but couldn't find the knockout blow "
            f"({last['total_return_pct']:+.1f}%)."
        )

    # Check if contrarian won
    if first["name"] == "Madame Contrarian":
        lines.append("Fear was the opportunity — the contrarian playbook delivers again! 🎯")
    elif first["name"] == "Professor Alpha":
        lines.append("The quant's discipline paid off. Indicators don't lie. 📐")
    elif first["name"] == "Deep Blue":
        lines.append("Follow the whales, ride the wave. On-chain intelligence wins the day. 🐋")

    return " ".join(lines)
