"""
ELO Rating System for AI Agent Arena.

Agents gain/lose ELO based on relative backtest performance.
Default starting rating: 1200. K-factor: 32.
"""
from dataclasses import dataclass, field


@dataclass
class AgentELO:
    name: str
    emoji: str
    rating: float = 1200.0
    history: list[float] = field(default_factory=lambda: [1200.0])
    wins: int = 0
    losses: int = 0
    draws: int = 0

    def win(self, opponent_rating: float, k: float = 32.0):
        expected = 1.0 / (1.0 + 10.0 ** ((opponent_rating - self.rating) / 400.0))
        self.rating += k * (1.0 - expected)
        self.history.append(self.rating)
        self.wins += 1

    def lose(self, opponent_rating: float, k: float = 32.0):
        expected = 1.0 / (1.0 + 10.0 ** ((opponent_rating - self.rating) / 400.0))
        self.rating += k * (0.0 - expected)
        self.history.append(self.rating)
        self.losses += 1

    def draw(self, opponent_rating: float, k: float = 16.0):
        expected = 1.0 / (1.0 + 10.0 ** ((opponent_rating - self.rating) / 400.0))
        self.rating += k * (0.5 - expected)
        self.history.append(self.rating)
        self.draws += 1


def rank_agents(results: list[dict]) -> list[dict]:
    """
    Given agent backtest results [{name, emoji, total_return_pct, sharpe_ratio, win_rate, max_drawdown_pct}],
    compute ELO updates (pairwise matchups) and return ranked list.
    """
    # Initialize ELO
    elos: dict[str, AgentELO] = {}
    for r in results:
        elos[r["name"]] = AgentELO(name=r["name"], emoji=r["emoji"])

    names = list(elos.keys())

    # Pairwise matchups
    for i in range(len(names)):
        for j in range(i + 1, len(names)):
            a_name = names[i]
            b_name = names[j]
            a_res = next(r for r in results if r["name"] == a_name)
            b_res = next(r for r in results if r["name"] == b_name)

            # Compare by composite score: 40% return + 30% sharpe + 15% win_rate - 15% drawdown
            def composite(r):
                return (
                    0.40 * r["total_return_pct"]
                    + 0.30 * r["sharpe_ratio"] * 100
                    + 0.15 * r["win_rate"]
                    - 0.15 * r["max_drawdown_pct"]
                )

            score_a = composite(a_res)
            score_b = composite(b_res)

            if abs(score_a - score_b) < 2:  # effectively tied
                elos[a_name].draw(elos[b_name].rating)
                elos[b_name].draw(elos[a_name].rating)
            elif score_a > score_b:
                elos[a_name].win(elos[b_name].rating)
                elos[b_name].lose(elos[a_name].rating)
            else:
                elos[b_name].win(elos[a_name].rating)
                elos[a_name].lose(elos[b_name].rating)

    # Sort by rating descending
    sorted_elos = sorted(elos.values(), key=lambda e: e.rating, reverse=True)

    return [
        {
            "rank": i + 1,
            "name": e.name,
            "emoji": e.emoji,
            "elo_rating": round(e.rating, 1),
            "wins": e.wins,
            "losses": e.losses,
            "draws": e.draws,
            "elo_history": [round(h, 1) for h in e.history],
            # Attach backtest data
            **next(r for r in results if r["name"] == e.name),
        }
        for i, e in enumerate(sorted_elos)
    ]
