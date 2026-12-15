# TeamAqua — MoneyAI (SmartWallet AI)

> **Paytm Hackathon, We Win These**  
> **Tagline:** *Your money has a plan before you spend it.*

**MoneyAI (SmartWallet AI)** is an AI-powered predictive financial management ecosystem that transforms a traditional digital wallet into an intelligent money-management companion. Instead of only showing a raw wallet balance, MoneyAI helps users understand their spending habits, reserve funds for upcoming bills, protect emergency savings, manage shared family and collaborative finances, and see how much they can **safely spend today**.

> **Hackathon Simulation Notice:** All wallet balances, transactions, credits, reloads, and collaborator invitations in this prototype are simulated (`LocalStorage`-backed) and strictly isolated from real Paytm, UPI, or banking rails. All money allocation recommendations require explicit user approval.

---

## Core Features

1. **Smart Spendability Score:** Calculates real-time uncommitted spending capacity via `Safe to Spend = Total Balance − Upcoming Commitments − Emergency Reserve` with a `Healthy` / `Moderate` / `At Risk` health indicator.
2. **AI Smart Money Allocation:** Recommends splitting incoming funds across **Upcoming Bills**, **Daily Expenses**, **Emergency Reserve**, and **Flexible Spending** using a Recharts donut visualization, progress bars, and **Accept / Modify / Reject** approval controls.
3. **Multi-Wallet Collection:** Manage **Personal Wallet**, **Family Wallet** (member allowances, category spending limits, household expense tracking), and **Collaborated Wallets** (e.g., *College Trip*, *Flat Expenses* with roles, contributions, and shared expenses).
4. **Money Split:** Divide available wallet balances into custom purpose buckets with amount or percentage entry and confirmation-protected deletion.
5. **Bills & Subscriptions Manager:** Track recurring commitments, upcoming due dates on a timeline, mark bills as paid, and auto-detect recurring payments via date-interval and amount-stability rules.
6. **Emergency Reserve & Savings Goals:** Protect safety funds separately from spendable cash (with step-up confirmation for emergency withdrawals) and track goals like *New Laptop*, *Vacation*, and *Emergency Fund*.
7. **Smart Reload Prediction:** Estimates daily burn rate and days remaining until balance reaches a low threshold, with a simulated **Reload Wallet** modal.
8. **Analytics & Deterministic Statistical Forecasting (No ML):** Interactive Recharts views (daily/weekly/monthly spend, category breakdown, income vs. expenses, wallet-wise spending, budget utilization) powered by **Simple Moving Average (SMA)**, **Weighted Moving Average (WMA)**, **Exponential Smoothing**, **Standard Deviation**, and **14-day Future Balance Projection**—without trained ML models.
9. **AQUAMAN — AI Financial Companion:** Floating context-aware assistant in the bottom-right corner that answers affordability and budgeting questions using live wallet state (and automatically closes when navigating tabs or tapping outside).

---

## Repository Structure

```text
TeamAqua/
├── README.md
├── BLUEPRINT.md                   # Product concept, modules & hackathon MVP plan
├── TECHNICAL_ARCHITECTURE.md      # Detailed technical architecture & data contracts
├── 05_Technical_Architecture.pdf  # Formatted 4-page architecture summary PDF
├── client/                        # React + Vite + Tailwind CSS + Recharts frontend
│   ├── src/
│   │   ├── components/            # Sidebar, TopBar, SpendabilityCard, SmartAllocationSection, AquamanChat, Modals
│   │   ├── context/               # Unified reactive WalletContext (LocalStorage persisted)
│   │   ├── data/                  # Realistic initial hackathon demo dataset
│   │   ├── pages/                 # All 9 interactive application routes
│   │   ├── services/              # Context-aware Aquaman assistant service
│   │   └── utils/                 # Deterministic statistical forecasting engine & formatters
└── prediction-engine/             # Python FastAPI statistical service (NumPy, Pandas, SciPy, Statsmodels)
    ├── main.py
    └── requirements.txt
```

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Lucide React, Recharts
- **State & Persistence:** React Context API + `localStorage`
- **Statistical Prediction Engine:** Python, FastAPI, NumPy, Pandas, SciPy, Statsmodels (`SimpleExpSmoothing`), Datetime (no ML models)
- **Architecture Ready For:** Node.js + Express, MongoDB, Firebase Auth/FCM, and server-side Gemini API integration

---

## Running Locally

### 1. Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173/` in your browser. No external API keys or credentials are required to run the full interactive hackathon demo.

### 2. Optional Python Statistical Prediction Service (`prediction-engine/`)
```bash
cd prediction-engine
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
API docs are available at `http://localhost:8000/docs` when running.
