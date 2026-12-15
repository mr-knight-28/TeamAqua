# Paytm SmartWallet AI — Technical Architecture

> **Project:** Paytm SmartWallet AI (`TeamAqua`)  
> **Companion Doc:** [BLUEPRINT.md](./BLUEPRINT.md)  
> **Architecture Focus:** Deterministic financial ledger + predictive ML microservice + context-grounded Gemini AI assistant

---

## 1. Architectural Principles

1. **Deterministic Core, Probabilistic Intelligence:**  
   All wallet balances, virtual bucket totals, Emergency Reserve locks, and **Smart Spendability Score** calculations execute deterministically in **Node.js + MongoDB**. Python ML models and the Gemini LLM *never* mutate balances directly—they output structured recommendations and explanations that require explicit user approval.
2. **Closed-Loop Shared State:**  
   Every financial event (credit, debit, bill detection, allocation approval) triggers a unified state recalculation across Spendability, Commitments, Smart Reload runway, and Alerts.
3. **Graceful Hackathon Resilience:**  
   If the Python ML service or Gemini API experiences latency or rate limits during a demo, the Express backend falls back cleanly to deterministic heuristics and structured templates so core flows never break.
4. **Strict Simulation Boundary:**  
   Every wallet, ledger entry, and payment event is tagged `isSimulated: true` and isolated from real banking/UPI/Paytm production rails.

---

## 2. High-Level System Architecture

```mermaid
flowchart TB
    subgraph CLIENT["Client Layer (React + Vite + Tailwind CSS)"]
        UI["Fintech Dashboard & Demo Simulator"]
        CHARTS["Recharts Visualizations"]
        FB_CLIENT["Firebase Auth + FCM Web SDK"]
    end

    subgraph API["Core Application Server (Node.js + Express)"]
        AUTH_MW["Firebase Token Auth & Consent Middleware"]
        LEDGER["Simulated Wallet & Bucket Ledger"]
        SPEND["Spendability Score Engine"]
        ALLOC["Allocation Orchestrator"]
        CTX["AI Context Assembler & Guardrails"]
        FALLBACK["Deterministic Fallback Engine"]
    end

    subgraph ML["ML Prediction Service (Python + FastAPI + Scikit-learn)"]
        REC["Recurring Bill & Subscription Detector"]
        BURN["Burn-Rate & Smart Reload Forecaster"]
        ANOM["Spending Anomaly Detector"]
    end

    subgraph DATA["Data & External Services"]
        MONGO[("MongoDB Atlas / Local")]
        GEMINI["Google Gemini API"]
        FCM["Firebase Cloud Messaging"]
    end

    UI -->|"HTTPS + Bearer JWT"| AUTH_MW
    CHARTS --> UI
    FB_CLIENT -->|"ID Token"| UI

    AUTH_MW --> LEDGER
    AUTH_MW --> SPEND
    AUTH_MW --> ALLOC
    AUTH_MW --> CTX

    LEDGER <-->|"Atomic Reads/Writes"| MONGO
    SPEND <--> MONGO
    ALLOC <--> MONGO

    ALLOC -->|"POST /ml/v1/analyze"| REC
    SPEND -->|"POST /ml/v1/forecast"| BURN
    LEDGER -->|"POST /ml/v1/anomalies"| ANOM

    CTX -->|"Grounded Financial Snapshot"| GEMINI
    CTX -->|"On timeout/error"| FALLBACK
    LEDGER -->|"Trigger Threshold Alert"| FCM
    FCM -->|"Push Notification"| FB_CLIENT
```

### Component Responsibilities

| Service / Layer | Technology | Primary Responsibility |
| :--- | :--- | :--- |
| **Web Client** | React, Vite, Tailwind CSS, Recharts | Renders Money Health hero card, interactive allocation sliders, bills timeline, AI assistant drawer, and hackathon simulation controls. |
| **Identity & Push** | Firebase Auth, FCM | Authenticates users via JWT ID tokens and delivers proactive low-balance / bill-due push alerts. |
| **Core Backend** | Node.js, Express, Mongoose | Authoritative business logic, simulated wallet ledger, Spendability math, bucket locking, Gemini orchestration, and ML bridge. |
| **ML Microservice** | Python 3.11+, FastAPI, Scikit-learn, Pandas | Time-series burn-rate regression, recurring transaction detection, and category anomaly detection. |
| **Database** | MongoDB | Stores user profiles, wallets, virtual bucket allocations, immutable simulated transactions, commitments, and alerts. |
| **LLM Reasoning** | Google Gemini API | Explains allocation choices in plain language and answers *"Can I afford X?"* queries grounded in live wallet JSON. |

---

## 3. Core Engine Design

### 3.1 Smart Spendability Engine (Deterministic)

Executed synchronously on every wallet read or mutation to guarantee consistent numbers across UI cards and AI responses:

$$\text{SafeToSpend} = \max\Big(0,\ \text{TotalBalance} - \text{PendingCommitments}_{H} - \text{ProtectedReserve} - \text{GoalLocks}\Big)$$

Where:
- $\text{TotalBalance}$: Current simulated wallet balance (`wallet.simulatedBalance`).
- $\text{PendingCommitments}_{H}$: Sum of unpaid recurring bills/subscriptions due within the active horizon $H$ (default: next 15 or 30 days, configurable per payday cycle).
- $\text{ProtectedReserve}$: `wallet.buckets.emergencyReserve` (or recommended reserve floor when unallocated).
- $\text{GoalLocks}$: Funds earmarked for user-defined savings goals.

**Spendability Health Tiering:**
- **Healthy:** $\text{SafeToSpend} \ge 0.25 \times \text{TotalBalance}$ and $\text{RunwayDays} > 7$
- **Caution:** $0 < \text{SafeToSpend} < 0.25 \times \text{TotalBalance}$ or $3 < \text{RunwayDays} \le 7$
- **Critical:** $\text{SafeToSpend} = 0$ or $\text{RunwayDays} \le 3$

### 3.2 Smart Money Allocation Engine (Hybrid Rules + AI)

Triggered whenever a simulated credit arrives (e.g., `+₹10,000`):

1. **Compute Uncovered Commitments:** Subtract already-allocated `upcomingBills` from total bills due before next expected credit.
2. **Estimate Daily Baseline:** Query trailing 30-day median daily spend + weekend multiplier (e.g., Fri–Sun spend factor) for `dailyExpenses`.
3. **Apply Emergency Buffer:** Compute `emergencyReserve` gap toward user target (e.g., 20% of credit up to target reserve).
4. **Assign Flexible Remainder:** Remaining incoming credit goes to `flexibleSpending`.
5. **Normalize & Explain:** Ensure bucket sum equals incoming credit (`sum == creditAmount`), persist as a `pending` `AllocationPlan`, and call Gemini to generate concise per-bucket explanations.
6. **Human-in-the-Loop Commit:** Buckets are only updated after `POST /api/v1/allocations/:planId/approve` (with optional user slider overrides).

### 3.3 Python ML Microservice (`ml-service`)

#### A. Recurring Bill & Subscription Detector
- **Input:** Last 60–90 days of `debit` transactions (`merchant`, `amount`, `category`, `timestamp`).
- **Pipeline:**
  1. Normalize merchant strings (lowercase, strip transaction suffixes/UPI IDs).
  2. Group by normalized merchant; require $\ge 2$ occurrences.
  3. Compute inter-transaction intervals $\Delta t$ (days) and coefficient of variation for amount ($\sigma / \mu$).
  4. Classify cadence: Weekly ($\Delta t \in [5, 9]$), Bi-weekly ($\Delta t \in [12, 16]$), Monthly ($\Delta t \in [26, 34]$).
  5. Output `confidenceScore` ($0$–$1$), `nextDueDate`, and `unusedFlag` (if subscription has zero recent engagement or matches unused-sub rules).

#### B. Burn-Rate & Smart Reload Forecaster
- **Input:** Daily aggregated discretionary spend series + day-of-week indicator (`isWeekend`).
- **Model:** Weighted rolling average + Ridge Regression (`sklearn.linear_model.Ridge`) predicting daily burn $\hat{d}_{t}$ for upcoming weekdays vs. weekends.
- **Output:**
  - `avgDailySpend`
  - `weekendMultiplier`
  - `daysUntilThreshold`: number of days until $\text{SpendableBalance} - \sum \hat{d}_t \le \text{lowBalanceThreshold}$ (e.g., `₹200` in `4 days`).

#### C. Spending Anomaly Detector
- **Model:** Per-category Z-score + `IsolationForest` on 7-day rolling category totals vs. trailing 60-day baseline.
- **Output:** Boolean flag + percentage delta (e.g., *"Food spending is 38% higher than your 4-week average"*).

### 3.4 Context-Grounded Gemini AI Assistant

To prevent hallucinated balances or unsafe financial math:
1. Express runs `buildFinancialContext(userId)` to fetch authoritative MongoDB state + latest ML forecast.
2. Context is injected as a strict JSON block into the Gemini system prompt alongside the user's question (e.g., *"Can I afford to spend ₹1,000 on shopping today?"*).
3. Gemini returns a structured JSON payload:
   - `verdict`: `"safe"` | `"caution"` | `"not_recommended"`
   - `headline`: Short 1-line decision
   - `reasoning`: References exact ₹ numbers from context (`SafeToSpend`, upcoming bills, weekend pattern)
   - `postSpendSafeToSpend`: Computed server-side (`SafeToSpend - requestedAmount`) and verified before returning to the client.

---

## 4. Key Runtime Sequence Flows

### 4.1 Incoming Credit & AI Allocation Approval

```mermaid
sequenceDiagram
    actor User
    participant UI as "React Dashboard"
    participant API as "Express Backend"
    participant ML as "Python ML Service"
    participant AI as "Gemini API"
    participant DB as "MongoDB"

    User->>UI: Clicks "Simulate +₹10,000 Credit"
    UI->>API: POST /api/v1/wallet/simulate-credit
    API->>DB: Insert simulated credit & increment balance
    API->>ML: POST /ml/v1/analyze (history + new balance)
    ML-->>API: Upcoming bills, burn rate, weekend factor
    API->>API: Compute 4-bucket split proposal
    API->>AI: Generate per-bucket plain-English reasons
    AI-->>API: Explanations JSON
    API->>DB: Save AllocationPlan (status: pending)
    API-->>UI: Return proposed split + explanations
    User->>UI: Adjusts sliders & clicks "Approve Plan"
    UI->>API: POST /api/v1/allocations/:id/approve
    API->>DB: Commit buckets & recalculate Spendability
    API-->>UI: Updated Money Health & Buckets
```

### 4.2 Simulated Spend with Emergency Reserve Protection

```mermaid
sequenceDiagram
    actor User
    participant UI as "React Dashboard"
    participant API as "Express Backend"
    participant DB as "MongoDB"

    User->>UI: Submits spend of ₹4,500
    UI->>API: POST /api/v1/wallet/simulate-spend
    API->>DB: Fetch wallet & non-reserve spendable balance
    alt Exceeds ordinary spendable (₹4,000) but <= Total (₹5,000)
        API-->>UI: 409 RESERVE_CONFIRMATION_REQUIRED (challengeId)
        UI-->>User: Prompt extra PIN / Emergency Confirmation modal
        User->>UI: Confirms Emergency Reserve use
        UI->>API: POST /api/v1/wallet/simulate-spend (challengeId + confirmed: true)
    end
    API->>DB: Atomic debit + adjust buckets + log transaction
    API-->>UI: Updated balance, Spendability Score & Reload Alert
```

---

## 5. Database Schema & Indexing (`MongoDB`)

### Collections

```javascript
// 1. users
{
  _id: ObjectId,
  firebaseUid: String,          // Unique index
  name: String,
  email: String,
  consentGiven: Boolean,        // Required before ML/AI transaction analysis
  preferences: {
    lowBalanceThreshold: Number, // Default: 200 (INR)
    reserveTargetPct: Number,    // Default: 20
    emergencyPinHash: String     // For simulated reserve unlock step
  },
  createdAt: Date
}

// 2. wallets (1:1 with user)
{
  _id: ObjectId,
  userId: ObjectId,             // Unique index
  simulatedBalance: Number,     // Authoritative simulated balance
  buckets: {
    upcomingBills: Number,
    dailyExpenses: Number,
    emergencyReserve: Number,
    flexibleSpending: Number
  },
  spendabilityCache: {
    safeToSpend: Number,
    upcomingCommitments: Number,
    recommendedReserve: Number,
    status: String,             // "healthy" | "caution" | "critical"
    updatedAt: Date
  }
}

// 3. transactions (Ledger)
{
  _id: ObjectId,
  userId: ObjectId,             // Compound index: { userId: 1, timestamp: -1 }
  type: String,                 // "credit" | "debit"
  amount: Number,               // Positive integer/float in INR
  category: String,             // "food" | "bills" | "shopping" | "transport" | "subscription" | "income"
  merchant: String,
  normalizedMerchant: String,   // Compound index: { userId: 1, normalizedMerchant: 1 }
  usedEmergencyReserve: Boolean,
  isSimulated: Boolean,         // Always true in prototype
  timestamp: Date
}

// 4. recurringCommitments
{
  _id: ObjectId,
  userId: ObjectId,             // Compound index: { userId: 1, status: 1, nextDueDate: 1 }
  name: String,
  normalizedMerchant: String,
  estimatedAmount: Number,
  cadence: String,              // "weekly" | "monthly"
  nextDueDate: Date,
  confidenceScore: Number,
  isUnusedFlagged: Boolean,
  status: String                // "upcoming" | "paid" | "dismissed"
}

// 5. allocationPlans
{
  _id: ObjectId,
  userId: ObjectId,
  triggerTransactionId: ObjectId,
  totalAmount: Number,
  proposedBuckets: Object,
  approvedBuckets: Object,
  explanations: Object,         // { upcomingBills: "...", dailyExpenses: "...", ... }
  status: String,               // "pending" | "approved" | "modified"
  createdAt: Date
}

// 6. alerts
{
  _id: ObjectId,
  userId: ObjectId,             // Compound index: { userId: 1, isRead: 1, createdAt: -1 }
  kind: String,                 // "shortfall" | "smart_reload" | "anomaly" | "unused_subscription"
  severity: String,             // "info" | "warning" | "critical"
  message: String,
  metadata: Object,
  isRead: Boolean,
  createdAt: Date
}

// 7. familyAllowances (Module 4 — Future Expansion / Schema-Ready)
{
  _id: ObjectId,
  parentUserId: ObjectId,
  dependentName: String,
  monthlyTotal: Number,
  categoryLimits: {
    transportation: Number,
    food: Number,
    emergency: Number
  },
  spentThisMonth: Object
}
```

---

## 6. API & Internal Service Contracts

### 6.1 Express Public REST API (`/api/v1`)

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/wallet/overview` | Returns balance, Spendability breakdown, buckets, ML reload runway, and unread alerts. |
| `POST` | `/wallet/simulate-credit` | Credits simulated funds and creates a `pending` AI `AllocationPlan`. |
| `POST` | `/wallet/simulate-spend` | Debits simulated funds; enforces Emergency Reserve confirmation if dipping into reserve. |
| `POST` | `/wallet/reload` | Executes manual simulated top-up triggered from Smart Reload banner. |
| `POST` | `/allocations/:planId/approve` | Commits user-approved or slider-adjusted bucket allocations. |
| `GET` | `/bills` | Returns detected recurring bills, due timeline, shortfall flags, and unused subscription alerts. |
| `POST` | `/ai/ask` | Grounded Gemini assistant endpoint for *"Can I afford X?"* and spending insights. |
| `GET` | `/transactions` | Paginated simulated transaction history with category filters. |
| `POST` | `/demo/reset` | Resets seeded 60-day dataset for repeatable hackathon judging demos. |

### 6.2 Python ML FastAPI Contract (`/ml/v1`)

| Method | Endpoint | Request Payload | Response Payload |
| :--- | :--- | :--- | :--- |
| `POST` | `/detect-recurring` | `{ transactions: [...] }` | `{ commitments: [...], unusedCandidates: [...] }` |
| `POST` | `/forecast-reload` | `{ transactions: [...], spendableBalance, lowThreshold }` | `{ avgDailySpend, weekendMultiplier, daysToThreshold, dailySeries: [...] }` |
| `POST` | `/detect-anomalies` | `{ transactions: [...] }` | `{ anomalies: [{ category, current7d, baselineAvg, pctDelta }] }` |

---

## 7. Security, Consent & Operational Considerations

- **Authentication:** Every `/api/v1/*` request validates a Firebase Auth ID token via `firebase-admin`. (For local demo mode, a clearly isolated demo-user switcher can be gated behind `NODE_ENV=development`.)
- **Consent Gate:** Transaction analysis for ML/Gemini requires `user.consentGiven === true`. Toggling consent off immediately stops AI/ML calls while retaining basic ledger views.
- **Secret Management:** `GEMINI_API_KEY`, `MONGODB_URI`, and Firebase service-account credentials live strictly in `.env` files excluded via `.gitignore`.
- **Emergency Reserve Guardrail:** Dipping into `buckets.emergencyReserve` requires an explicit step-up verification check on the backend, preventing single-click accidental spend.
- **Prompt Injection Defense:** User questions in `/api/ai/ask` are placed in the user role turn, never interpolated into system instructions, and numerical verdicts are validated against server-computed `safeToSpend`.

---

## 8. Local Development & Deployment Topology

| Environment | Frontend (`client`) | Core API (`server`) | ML Service (`ml-service`) | Database |
| :--- | :--- | :--- | :--- | :--- |
| **Local Dev** | `http://localhost:5173` (Vite) | `http://localhost:5000` (Express) | `http://localhost:8000` (Uvicorn/FastAPI) | Local MongoDB or Atlas M0 |
| **Hackathon Cloud** | Vercel / Firebase Hosting | Render / Google Cloud Run | Render / Google Cloud Run (private URL) | MongoDB Atlas |

### Startup Dependency Order
1. Start **MongoDB** and run seed script (`server/src/seed/seedDemoData.js`) for a realistic 60-day transaction history (Netflix ₹199, Electricity ₹1,500, Mobile Recharge ₹299, Swiggy/Zomato food spikes on weekends, Metro/Uber transport).
2. Start **Python ML Service** (`uvicorn app:app --port 8000`).
3. Start **Express Core API** (`npm run dev` on port `5000`).
4. Start **React Vite Client** (`npm run dev` on port `5173`).
