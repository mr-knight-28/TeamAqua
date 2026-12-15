"""
MoneyAI / Paytm SmartWallet AI — Mathematical & Statistical Prediction Engine (No ML).
Uses NumPy, Pandas, SciPy, Statsmodels (optional/exponential smoothing), and Datetime.
No scikit-learn, TensorFlow, PyTorch, or trained ML models are used.
"""

from datetime import datetime, timedelta
from typing import List, Optional
import numpy as np
import pandas as pd
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

try:
    from statsmodels.tsa.holtwinters import SimpleExpSmoothing
    HAS_STATSMODELS = True
except ImportError:
    HAS_STATSMODELS = False

app = FastAPI(title="MoneyAI Statistical Prediction Engine", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class TransactionItem(BaseModel):
    title: str
    category: str
    date: str
    amount: float
    type: str  # "income" | "expense"


class ForecastRequest(BaseModel):
    current_balance: float
    emergency_reserve: float = 0.0
    upcoming_commitments: float = 0.0
    expected_income: float = 0.0
    threshold: float = 200.0
    alpha: float = 0.35
    horizon_days: int = 14
    transactions: List[TransactionItem]


@app.get("/health")
def health():
    return {"status": "ok", "engine": "deterministic-statistical", "ml_models": False}


@app.post("/api/stats/forecast")
def statistical_forecast(payload: ForecastRequest):
    df = pd.DataFrame([t.model_dump() for t in payload.transactions])
    if df.empty:
        avg_daily = 400.0
        sma7 = wma7 = ema_forecast = avg_daily
        std_dev = 0.0
    else:
        df["date_parsed"] = pd.to_datetime(df["date"]).dt.date
        expenses = df[df["type"] == "expense"]
        daily = expenses.groupby("date_parsed")["amount"].sum().sort_index()

        # Fill missing days in trailing 21-day window
        end_day = datetime.now().date()
        date_range = [end_day - timedelta(days=i) for i in range(20, -1, -1)]
        series = np.array([float(daily.get(d, 0.0)) for d in date_range], dtype=float)

        sma7 = float(np.mean(series[-7:]))
        weights = np.arange(1, len(series[-7:]) + 1, dtype=float)
        wma7 = float(np.average(series[-7:], weights=weights))
        std_dev = float(np.std(series))

        if HAS_STATSMODELS and np.count_nonzero(series) >= 3:
            model = SimpleExpSmoothing(series, initialization_method="heuristic").fit(
                smoothing_level=payload.alpha, optimized=False
            )
            ema_forecast = float(model.forecast(1)[0])
        else:
            smoothed = series[0]
            for val in series[1:]:
                smoothed = payload.alpha * val + (1.0 - payload.alpha) * smoothed
            ema_forecast = float(smoothed)

        avg_daily = max(1.0, round(0.55 * wma7 + 0.45 * ema_forecast, 2))

    # Smart Spendability Formula
    safe_to_spend = max(
        0.0,
        payload.current_balance - payload.upcoming_commitments - payload.emergency_reserve,
    )

    # Smart Reload Prediction
    effective_pool = max(
        0.0,
        payload.current_balance - payload.emergency_reserve - payload.upcoming_commitments,
    )
    days_until_threshold = max(0, int((effective_pool - payload.threshold) // avg_daily))

    # Future Wallet Balance Prediction
    future_balance = (
        payload.current_balance
        + payload.expected_income
        - (avg_daily * payload.horizon_days)
        - payload.upcoming_commitments
    )

    return {
        "sma_7d": round(sma7, 2),
        "wma_7d": round(wma7, 2),
        "exponential_smoothing": round(ema_forecast, 2),
        "std_dev": round(std_dev, 2),
        "avg_daily_expenditure": round(avg_daily, 2),
        "safe_to_spend": round(safe_to_spend, 2),
        "days_until_threshold": days_until_threshold,
        "projected_future_balance": round(future_balance, 2),
    }


@app.post("/api/stats/recurring")
def detect_recurring(transactions: List[TransactionItem]):
    expenses = [t for t in transactions if t.type == "expense"]
    if not expenses:
        return {"recurring": []}

    df = pd.DataFrame([t.model_dump() for t in expenses])
    df["norm_title"] = df["title"].str.strip().str.lower()
    df["date_dt"] = pd.to_datetime(df["date"])

    results = []
    for norm_title, grp in df.groupby("norm_title"):
        if len(grp) < 2:
            continue
        grp = grp.sort_values("date_dt")
        intervals = grp["date_dt"].diff().dropna().dt.days.to_numpy()
        avg_interval = float(np.mean(intervals))
        amounts = grp["amount"].to_numpy(dtype=float)
        mean_amt = float(np.mean(amounts))
        cv = float(np.std(amounts) / mean_amt) if mean_amt > 0 else 1.0

        cadence: Optional[str] = None
        if 5 <= avg_interval <= 9:
            cadence = "Weekly"
        elif 25 <= avg_interval <= 35:
            cadence = "Monthly"
        elif 350 <= avg_interval <= 380:
            cadence = "Yearly"

        if cadence and cv <= 0.15:
            results.append({
                "title": grp["title"].iloc[-1],
                "category": grp["category"].iloc[-1],
                "cadence": cadence,
                "estimated_amount": round(mean_amt, 2),
                "avg_interval_days": round(avg_interval),
                "confidence_pct": min(99, round((1.0 - cv) * 100)),
            })

    return {"recurring": results}
