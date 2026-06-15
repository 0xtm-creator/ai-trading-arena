# BNB Hack: AI Trading Agent Edition — Submission

## Project Name
**AI Trading Arena** — Three AI Agents. One Market. Zero Mercy.

## Track
Track 2: Strategy Skills

## Elevator Pitch (one sentence)
> Watch three AI trading agents with radically different personalities battle each other on real market data, with live ELO rankings, AI fight commentary, and one-click copy trading.

## Description

AI Trading Arena is an interactive multi-agent trading battleground where three AI agents — each with a unique strategy and personality — analyze the same market and produce independent trading signals. Users watch the agents compete, compare their performance via ELO rankings, tune their parameters, and follow the champion.

### The Three Agents

| Agent | Strategy | Personality |
|-------|----------|-------------|
| 📐 **Professor Alpha** | RSI, MACD, Bollinger Bands, SMA crossovers | Disciplined quant — never breaks the rules |
| 🦊 **Madame Contrarian** | Fear & Greed Index inversion, sentiment extremes | Buys when others panic, sells when they're euphoric |
| 🐋 **Deep Blue** | Volume anomaly detection, whale flow tracking | Shadow detective — follows the smart money |

### Key Features

- **Real-time multi-agent signals** — Three agents analyze the same market, produce independent BUY/SELL/HOLD with confidence scores and reasoning
- **ELO ranking system** — Pairwise matchups over historical backtests determine the champion
- **AI fight commentary** — Auto-generated play-by-play announcing winners and losers
- **Interactive parameter tuning** — Adjust each agent's thresholds (RSI levels, fear/greed boundaries, volume sensitivity) with live sliders
- **Trade history with PnL** — Every trade logged with date, amount, value, and profit/loss percentage
- **Copy trading workflow** — Follow any agent's signal with entry price, stop loss, and take profit
- **Multi-coin support** — BNB, BTC, ETH, SOL, XRP, DOGE
- **Configurable backtest** — 30/60/90/180 day periods with date-labeled equity curves and buy/sell markers

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, TypeScript, Tailwind CSS, Recharts |
| Backend | Python FastAPI |
| Data | Binance API (real-time), CoinMarketCap API, Mock data fallback |
| Blockchain | BNBAgent SDK (agent identity), Trust Wallet Agent Kit (execution) |

### How It Uses Sponsor Technology

- **CoinMarketCap API** — Market quotes, historical OHLCV, Fear & Greed Index, trending gainers/losers
- **Trust Wallet Agent Kit** — Copy-trade execution path for users following agent signals
- **BNB AI Agent SDK** — On-chain agent identity registration via ERC-8004

### Architecture

```
CMC/Binance API → MarketSnapshot → [Professor Alpha | Madame Contrarian | Deep Blue]
                                              ↓
                                    TradeSignals + Confidence
                                              ↓
                              Backtest Engine → ELO Rankings → AI Commentator
                                              ↓
                                    Next.js Arena Dashboard
```

## Demo Video Script (3 minutes)

See [DEMO_SCRIPT.md](./DEMO_SCRIPT.md)

## Links

- **GitHub:** [your-repo-url]
- **Live Demo:** [your-demo-url]

## Team

Solo — AI-assisted development with Claude Code

---

Built for BNB Hack: AI Trading Agent Edition · June 2026
