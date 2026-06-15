# 🏟️ AI Trading Arena

**Three AI agents. One market. Zero mercy.**

Watch AI trading agents with distinct personalities battle for dominance using real-time market data from CoinMarketCap. Built for the **BNB Hack: AI Trading Agent Edition 2026**.

## The Agents

| Agent | Strategy | Personality |
|-------|----------|-------------|
| 📐 **Professor Alpha** | Technical Analysis (RSI, MACD, Bollinger) | Disciplined quant, never breaks the rules |
| 🦊 **Madame Contrarian** | Fear & Greed Inversion | Buys blood in the streets, sells euphoria |
| 🐋 **Deep Blue** | Whale Tracking & Volume Anomaly | Shadow detective, follows the smart money |

## Tech Stack

- **Frontend:** Next.js 14 + TypeScript + Tailwind CSS + Recharts
- **Backend:** Python FastAPI
- **Data:** CoinMarketCap API (real-time quotes, historical OHLCV, Fear & Greed)
- **AI:** OpenAI/DeepSeek API (commentary generation)
- **Blockchain:** BNBAgent SDK, Trust Wallet Agent Kit (agent identity & execution)

## Quick Start

### 1. Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your CMC_API_KEY and OPENAI_API_KEY
pip install -r requirements.txt
python -m backend.main
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/health` | Health check |
| `GET /api/signals?symbol=BNB` | Live signals from all agents |
| `GET /api/arena?symbol=BNB` | Full arena: signals + rankings + commentary |
| `GET /api/backtest?symbol=BNB&count=90` | Historical backtest results |
| `GET /api/rankings?symbol=BNB` | Current ELO leaderboard |

## Project Structure

```
ai-trading-arena/
├── backend/
│   ├── agents/           # Trading agent implementations
│   ├── data/             # CMC API client
│   ├── engine/           # Backtest + ELO ranking
│   ├── commentary/       # AI commentator
│   ├── api/              # FastAPI server
│   └── main.py           # Entry point
├── frontend/
│   └── src/
│       ├── app/          # Next.js app router
│       ├── components/   # React components
│       └── lib/          # API client
└── README.md
```

## License

MIT — Built for BNB Hack 2026
