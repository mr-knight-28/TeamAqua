# TeamAqua — Paytm SmartWallet AI Blueprint

> **Hackathon Track:** AI + FinTech  
> **Project:** Paytm SmartWallet AI  
> **Tagline:** *Your money has a plan before you spend it.*  
> **Repo Goal:** *Paytm Hackathon, We Win These*

---

## 1. Vision & Problem Statement

### The Problem
Digital wallet users always know **how much money they have**, but rarely know **how much of it they can safely spend**. Standard payment apps are reactive—they show a raw balance and a transaction log after money is gone, forcing users into mental math to avoid missing upcoming bills or draining emergency cash.

### The Solution: Paytm SmartWallet AI
An AI-powered predictive wallet companion that understands spending habits, detects upcoming commitments, recommends how to allocate incoming money, and calculates a real-time **Smart Spendability Score**—always keeping the user in control via explicit approval.

Instead of just displaying a wallet balance, Paytm tells users:
- **How much** money they should reserve.
- **How much** they can **safely spend today**.
- **Which upcoming payments** they need to prepare for.
- **Whether** they are spending more than usual.
- **How** to distribute money across personal expenses, savings, and financial goals.

> **Simulation Boundary (Hackathon Prototype):** Actual Paytm wallet integration, live balance modification, and real payment execution require authorized APIs and regulatory permissions. This prototype simulates wallet transactions, incoming credits, and sample transaction histories, clearly distinguishing simulated operations from real transactions.

---

## 2. Central Architecture: The AI Financial Brain

Every feature connects to one central **AI Financial Brain** rather than operating as isolated widgets.

### Inputs Analyzed (With User Consent)
1. Transaction history
2. Upcoming bills and subscriptions
3. Spending patterns and frequency (e.g., weekday vs. weekend spikes)
4. Wallet balance and incoming credits
5. User-defined financial goals
6. Family allowance and emergency reserve requirements

### Closed-Loop Ecosystem Flow

```mermaid
flowchart TD
    W["Paytm Wallet (Simulated Balance, Credits & Transactions)"] --> BRAIN["Central AI Financial Brain"]
    CONSENT["User Profile, Goals & Consent"] --> BRAIN

    subgraph AI["AI Financial Brain (Gemini API + Python Scikit-learn)"]
        A1["Spending Pattern & Anomaly Analyzer"]
        A2["Recurring Bill & Subscription Detector"]
        A3["Burn-Rate & Depletion Predictor"]
        A4["Conversational Financial Advisor"]
    end

    BRAIN --> AI

    AI --> M1["Module 1: AI Smart Money Allocation"]
    AI --> M2["Module 2: Smart Spendability Score"]
    AI --> M3["Module 3: Smart Bills & Subscription Manager"]
    AI --> M4["Module 4: Family Allowance Wallet"]
    AI --> M5["Module 5: Emergency Reserve + Smart Reload"]

    M3 -->|"Reserves upcoming due amounts"| M1
    M3 -->|"Deducts commitments"| M2
    M5 -->|"Deducts protected reserve"| M2
    M2 -->|"Triggers low-runway alert"| M5

    M1 --> ACT["User Approval & Action (Approve / Modify / Reserve / Spend)"]
    M2 --> ACT
    M3 --> ACT
    M5 --> ACT
    ACT --> W
```

### How the Modules Communicate (Example Scenario)
1. **Bill Manager** detects an upcoming ₹1,500 electricity bill.
2. **Allocation Engine** recommends reserving ₹1,500 in the Upcoming Bills bucket.
3. **Spendability Engine** automatically lowers the user's *Safe to Spend Today* figure.
4. **AI Assistant** explains in plain language why available spending decreased.
5. **Smart Reload** warns the user if remaining funds are projected to dip below threshold before payday.

---

## 3. Detailed Module Specifications

### Module 1: AI-Powered Smart Money Allocation *(Essential — Priority 1)*
Whenever money enters the wallet, the AI proposes splitting it across virtual allocation buckets. **The user approves or modifies every allocation.**

**Illustrative Example — User Receives ₹10,000:**

| Virtual Bucket | Suggested Amount | % Share | AI Explainability Reason |
| :--- | :---: | :---: | :--- |
| **Upcoming Bills** | ₹3,000 | 30% | Your electricity bill and mobile recharge are due soon. |
| **Daily Expenses** | ₹2,500 | 25% | Your average weekly food & daily spending is ₹1,500. |
| **Emergency Reserve** | ₹2,000 | 20% | Keeping ₹2,000 aside helps handle unexpected expenses. |
| **Flexible Spending** | ₹2,500 | 25% | Discretionary balance adjusted for higher weekend spending. |

**Capabilities:**
- One-tap **Approve Plan** or interactive sliders to rebalance buckets before confirming.
- Per-bucket plain-English rationale generated from transaction history + bill schedule.

---

### Module 2: Smart Spendability Score *(Essential — Priority 2, Main Differentiator)*
Replaces passive balance anxiety with an actionable daily spending limit.

$$\text{Safe to Spend} = \text{Total Balance} - \text{Upcoming Commitments} - \text{Recommended Reserve}$$

**Illustrative Money Health Card:**
- **Total Balance:** ₹5,000
- **Upcoming Commitments:** ₹2,000
- **Recommended Reserve:** ₹1,150
- **Safe to Spend Today:** **₹1,850** *(Healthy spending position)*

**Interactive Affordability Q&A:**
- User asks: *"Can I afford to spend ₹1,000 on shopping today?"*
- AI evaluates: `₹1,000 <= ₹1,850 (Safe to Spend)`, checks days until next recurring bill and weekend spend rate, and answers with exact remaining buffer (`₹850`) and impact on goals.

---

### Module 3: Smart Bills & Subscription Manager *(Essential — Priority 3)*
Automatically detects recurring obligations from transaction logs and feeds them into Modules 1 and 2.

**Sample Tracked Commitments:**
- **Netflix:** ₹199/month
- **Electricity:** ₹1,500/month
- **Mobile Recharge:** ₹299/month

**Capabilities:**
- Detect recurring bills & subscriptions automatically (merchant + cadence + variance).
- Display upcoming payment due dates and estimated amounts.
- Recommend reserving required amounts in advance.
- Alert users ahead of time when projected balance will be insufficient.
- Flag low-usage or potentially unwanted subscriptions for cancellation.

---

### Module 4: Family Allowance Wallet *(Future Expansion — Priority 7)*
Extends Paytm SmartWallet AI to households, parents, and students.

**Sample Monthly Allowance Split (₹4,000 Total):**

| Category | Allocation | Guardrail |
| :--- | :---: | :--- |
| **Transportation** | ₹2,000 | Optional category limit |
| **Food** | ₹1,500 | Optional category limit |
| **Emergency** | ₹500 | Protected reserve |

**Capabilities:**
- Parents allocate monthly allowances and set optional category-based limits.
- Parents view permitted spending summaries without micro-managing individual items.
- Students retain spending independence within safe boundaries.
- AI recommends improved allowance splits based on historical category usage.

---

### Module 5: Emergency Reserve + Smart Reload *(Additional — Priorities 5 & 6)*

**Emergency Reserve:**
- Earmarks a protected portion of the wallet (e.g., ₹1,000 reserved out of ₹5,000 total → ₹4,000 available for ordinary spending).
- Dipping into the Emergency Reserve triggers an **extra confirmation / authentication step** to prevent impulsive spending.

**Smart Reload:**
- Predicts wallet depletion using rolling average daily burn rate.
- Example alert: *"Based on your average daily spending, your wallet may fall below ₹200 within 4 days. Consider adding funds."*
- User triggers a manual (simulated) wallet reload directly from the alert.

---

## 4. Hackathon MVP Priority Plan

Do **not** build all seven capabilities with equal depth. Deliver an airtight end-to-end MVP centered on Priorities 1–4 first, then layer 5–6, and showcase 7 cleanly.

| Priority | Feature | Importance | Target Build Depth |
| :---: | :--- | :--- | :--- |
| **1** | **AI Smart Money Allocation** | Essential | Full interactive split workflow + AI rationale + approval state |
| **2** | **Smart Spendability Score** | Essential | Hero Money Health card + live formula recalculation |
| **3** | **Upcoming Bills & Commitments** | Essential | Auto-detected recurring list, due timeline, shortfall & unused flags |
| **4** | **AI Financial Assistant** | Essential | Gemini chat grounded in live wallet, bills, and spendability data |
| **5** | **Emergency Reserve** | Additional | Locked reserve bucket + secondary PIN/confirm modal on breach |
| **6** | **Smart Reload Prediction** | Additional | ML burn-rate days-left banner + one-click simulated top-up |
| **7** | **Family Allowance Wallet** | Future Expansion | Schema-ready + interactive preview tab/mock view for pitch |

---

## 5. Technology Stack & Architecture

| Component | Technology | Responsibility |
| :--- | :--- | :--- |
| **Frontend** | React + Vite + Tailwind CSS | Fintech UI, Money Health dashboard, allocation sliders, demo simulator |
| **Charts** | Recharts | Spendability donut/bar, cashflow forecast line, category breakdown |
| **Backend** | Node.js + Express | REST API, business rules, Spendability calculation, MongoDB persistence |
| **Database** | MongoDB | Users, simulated wallets, virtual buckets, transactions, bills, alerts |
| **AI Assistant** | Gemini API | Natural language affordability checks & bucket recommendation explanations |
| **Prediction / ML** | Python + Scikit-learn (FastAPI/Flask) | Recurring bill clustering, daily burn-rate regression, low-balance forecasting |
| **Authentication** | Firebase Auth | Secure user login & session identity |
| **Notifications** | Firebase Cloud Messaging (FCM) | Push alerts for upcoming bills, insufficient balance, and Smart Reload |

---

## 6. Recommended Repository Layout (`TeamAqua/`)

```text
TeamAqua/
├── README.md
├── BLUEPRINT.md
├── client/                     # React + Vite + Tailwind CSS + Recharts + Firebase Auth
│   ├── src/
│   │   ├── components/
│   │   │   ├── SpendabilityHero.jsx
│   │   │   ├── AllocationModal.jsx
│   │   │   ├── BillsTimeline.jsx
│   │   │   ├── AssistantDrawer.jsx
│   │   │   ├── EmergencyReserveCard.jsx
│   │   │   ├── SmartReloadBanner.jsx
│   │   │   ├── FamilyAllowancePreview.jsx
│   │   │   └── DemoSimulatorBar.jsx
│   │   ├── pages/
│   │   └── services/
├── server/                     # Node.js + Express + MongoDB + Gemini SDK
│   ├── src/
│   │   ├── models/             # User, Wallet, Transaction, Commitment, Alert
│   │   ├── routes/             # /wallet, /allocations, /bills, /ai, /ml
│   │   ├── services/           # spendabilityEngine.js, geminiService.js, mlBridge.js
│   │   └── seed/               # Realistic 60-90 day Indian UPI/wallet sample dataset
└── ml-service/                 # Python + Scikit-learn microservice
    ├── app.py                  # FastAPI / Flask endpoints
    ├── bill_detector.py        # Recurring payment & cadence detection
    └── burn_predictor.py       # Daily spend regression & days-to-threshold forecast
```

---

## 7. Core Data Models & API Contract

### MongoDB Collections
- **`users`**: `firebaseUid`, `name`, `email`, `consentGiven`, `lowBalanceThreshold` (default `200`), `reserveTargetPct`
- **`wallets`**: `userId`, `simulatedBalance`, `buckets: { upcomingBills, dailyExpenses, emergencyReserve, flexibleSpending }`, `lastApprovedAt`
- **`transactions`**: `userId`, `type` (`credit` | `debit`), `amount`, `category`, `merchant`, `timestamp`, `isSimulated: true`
- **`commitments`**: `userId`, `name`, `estimatedAmount`, `cadence`, `nextDueDate`, `status` (`upcoming` | `paid` | `unused_flagged`)
- **`alerts`**: `userId`, `kind` (`shortfall` | `smart_reload` | `anomaly` | `unused_subscription`), `message`, `isRead`

### Key REST & AI Endpoints
- `GET /api/wallet/overview` — Returns `simulatedBalance`, `safeToSpend`, `upcomingCommitments`, `recommendedReserve`, bucket balances, and active alerts.
- `POST /api/wallet/simulate-credit` — Simulates incoming money (e.g., `+₹10,000`), calls ML/AI to propose bucket splits + explanations.
- `POST /api/allocations/approve` — Applies user-confirmed or slider-adjusted bucket amounts.
- `POST /api/wallet/simulate-spend` — Records a simulated debit; if spend exceeds non-reserve funds, requires secondary Emergency Reserve confirmation.
- `GET /api/bills` — Returns detected recurring bills, due dates, shortfall warnings, and unused subscription flags.
- `POST /api/ai/ask` — Sends user affordability/spending questions along with live wallet JSON context to Gemini API.
- `POST /api/ml/analyze` — Sends transaction history to Python Scikit-learn service for burn-rate prediction and recurring commitment detection.

---

## 8. Hackathon Pitch & Live Demo Strategy

### Why This Concept Wins
1. **Solves a Real Daily Problem:** Users know their balance, not their safe-to-spend amount.
2. **Increases Wallet Engagement:** Gives users proactive reasons to open Paytm daily (check spendability, review upcoming bills, monitor goals, get AI recommendations).
3. **Expandable Ecosystem:** Starts with personal smart budgeting and scales seamlessly into family allowances, subscription management, and savings/credit products.

### 3-Minute Demo Flow
1. **Hook (30s):** Show a ₹5,000 wallet balance vs. **Safe to Spend Today: ₹1,850** (`₹5,000 − ₹2,000 commitments − ₹1,150 reserve`).
2. **Incoming Credit + AI Allocation (45s):** Click *"Simulate +₹10,000"* → AI proposes the 4-bucket plan with clear reasons → adjust one slider → click **Approve Plan**.
3. **Bills & Subscriptions (30s):** Show auto-detected Netflix (`₹199`), Electricity (`₹1,500`), Mobile Recharge (`₹299`), and an unused subscription alert.
4. **AI Affordability Check (45s):** Ask *"Can I afford ₹1,000 on shopping today?"* (Approved with remaining buffer explanation) and *"Can I spend ₹4,000 today?"* (Blocked/warned because it breaches bills & reserve).
5. **Smart Reload & Family Roadmap (30s):** Highlight the *"Below ₹200 in 4 days"* prediction banner, demonstrate Emergency Reserve lock confirmation, and close on the Family Allowance Wallet vision.
