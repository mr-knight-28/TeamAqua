/**
 * Deterministic Mathematical & Statistical Forecasting Engine (No Machine Learning).
 * Mirrors the Python NumPy / Pandas / Statsmodels / SciPy prediction engine.
 * Implements:
 * 1. Simple Moving Average (SMA)
 * 2. Weighted Moving Average (WMA)
 * 3. Single Exponential Smoothing (EMA)
 * 4. Standard Deviation & Spending Variability
 * 5. Future Wallet Balance Prediction
 * 6. Recurring Payment Detection (Interval & Amount Rule Matching)
 * 7. Smart Spendability & Smart Reload Prediction
 */

export function computeSMA(values, windowSize = 7) {
  if (!values || values.length === 0) return 0;
  const slice = values.slice(-Math.min(windowSize, values.length));
  const sum = slice.reduce((acc, v) => acc + v, 0);
  return Number((sum / slice.length).toFixed(2));
}

export function computeWMA(values, windowSize = 7) {
  if (!values || values.length === 0) return 0;
  const slice = values.slice(-Math.min(windowSize, values.length));
  let weightedSum = 0;
  let weightTotal = 0;
  slice.forEach((val, idx) => {
    const weight = idx + 1; // linear recency weighting
    weightedSum += val * weight;
    weightTotal += weight;
  });
  return weightTotal > 0 ? Number((weightedSum / weightTotal).toFixed(2)) : 0;
}

export function computeExponentialSmoothing(values, alpha = 0.35) {
  if (!values || values.length === 0) return { forecast: 0, series: [] };
  let smoothed = values[0];
  const series = [Number(smoothed.toFixed(2))];
  for (let i = 1; i < values.length; i += 1) {
    smoothed = alpha * values[i] + (1 - alpha) * smoothed;
    series.push(Number(smoothed.toFixed(2)));
  }
  return {
    forecast: Number(smoothed.toFixed(2)),
    series,
  };
}

export function computeStdDev(values) {
  if (!values || values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance =
    values.reduce((acc, val) => acc + (val - mean) ** 2, 0) / values.length;
  return Number(Math.sqrt(variance).toFixed(2));
}

export function buildDailyExpenseSeries(transactions, days = 30) {
  const today = new Date();
  const dayMap = new Map();

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    dayMap.set(key, 0);
  }

  transactions.forEach((tx) => {
    if (tx.type !== 'expense') return;
    const key = tx.date.split('T')[0];
    if (dayMap.has(key)) {
      dayMap.set(key, dayMap.get(key) + Number(tx.amount || 0));
    }
  });

  return Array.from(dayMap.entries()).map(([date, amount]) => ({
    date,
    label: new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
    amount,
  }));
}

export function computeSpendability(totalBalance, upcomingCommitments, emergencyReserve) {
  const balance = Math.max(0, Number(totalBalance) || 0);
  const commitments = Math.max(0, Number(upcomingCommitments) || 0);
  const reserve = Math.max(0, Number(emergencyReserve) || 0);
  const rawSafe = balance - commitments - reserve;
  const safeToSpend = Math.max(0, rawSafe);
  const ratio = balance > 0 ? safeToSpend / balance : 0;

  let health = 'Healthy';
  let healthTone = 'success';
  let reason = `You have ${Math.round(ratio * 100)}% of your wallet freely spendable after protecting ₹${commitments.toLocaleString('en-IN')} for upcoming bills and ₹${reserve.toLocaleString('en-IN')} in Emergency Reserve.`;

  if (rawSafe <= 0 || ratio < 0.15) {
    health = 'At Risk';
    healthTone = 'danger';
    reason =
      rawSafe <= 0
        ? `Upcoming bills (₹${commitments.toLocaleString('en-IN')}) and emergency reserve (₹${reserve.toLocaleString('en-IN')}) exceed or exhaust your current balance.`
        : `Only ${Math.round(ratio * 100)}% of your balance remains uncommitted. Defer discretionary purchases until your next credit or reload.`;
  } else if (ratio < 0.35) {
    health = 'Moderate';
    healthTone = 'warning';
    reason = `Your bills and reserve are covered, leaving a moderate ${Math.round(ratio * 100)}% flexible buffer. Keep daily discretionary spending steady.`;
  }

  return {
    totalBalance: balance,
    upcomingCommitments: commitments,
    emergencyReserve: reserve,
    safeToSpend,
    shortfall: rawSafe < 0 ? Math.abs(rawSafe) : 0,
    ratio: Number((ratio * 100).toFixed(1)),
    health,
    healthTone,
    reason,
  };
}

export function predictSmartReload({
  currentBalance,
  emergencyReserve,
  transactions,
  upcomingBills,
  threshold = 200,
  alpha = 0.35,
}) {
  const dailySeries = buildDailyExpenseSeries(transactions, 21);
  const values = dailySeries.map((d) => d.amount);
  const sma7 = computeSMA(values, 7);
  const wma7 = computeWMA(values, 7);
  const ema = computeExponentialSmoothing(values, alpha);
  const stdDev = computeStdDev(values);

  // Blend WMA & EMA for responsive deterministic daily expenditure estimate
  const nonZeroValues = values.filter((v) => v > 0);
  const activeMean =
    nonZeroValues.length > 0
      ? nonZeroValues.reduce((a, b) => a + b, 0) / nonZeroValues.length
      : 0;
  const avgDailySpending = Math.max(
    1,
    Math.round(wma7 > 0 ? 0.55 * wma7 + 0.45 * ema.forecast : activeMean || 450)
  );

  const spendablePool = Math.max(0, Number(currentBalance) - Number(emergencyReserve || 0));
  const unpaidSoon = upcomingBills
    .filter((b) => b.status !== 'paid')
    .reduce((sum, b) => sum + Number(b.amount || 0), 0);

  const effectivePool = Math.max(0, spendablePool - unpaidSoon);
  const daysUntilThreshold = Math.max(
    0,
    Math.floor((effectivePool - threshold) / avgDailySpending)
  );

  const isLowSoon = daysUntilThreshold <= 5;
  const suggestedReloadAmount = isLowSoon
    ? Math.max(1000, Math.ceil((avgDailySpending * 10 - effectivePool) / 500) * 500)
    : Math.max(1000, Math.ceil((avgDailySpending * 7) / 500) * 500);

  return {
    currentBalance,
    spendablePool,
    effectivePool,
    avgDailySpending,
    sma7,
    wma7,
    emaForecast: ema.forecast,
    stdDev,
    threshold,
    estimatedDaysLeft: daysUntilThreshold,
    suggestedReloadAmount,
    isLowSoon,
    message:
      daysUntilThreshold === 0
        ? `After upcoming bills and reserve, spendable funds are already at or below ₹${threshold.toLocaleString('en-IN')}.`
        : `Based on your statistical daily burn (₹${avgDailySpending.toLocaleString('en-IN')}/day), your spendable balance may fall below ₹${threshold.toLocaleString('en-IN')} within ${daysUntilThreshold} day${daysUntilThreshold === 1 ? '' : 's'}.`,
  };
}

export function predictFutureBalance({
  currentBalance,
  expectedIncome = 0,
  avgDailySpending,
  upcomingBills = [],
  days = 14,
}) {
  const points = [];
  let running = Number(currentBalance) || 0;
  const today = new Date();

  for (let dayOffset = 0; dayOffset <= days; dayOffset += 1) {
    const d = new Date(today);
    d.setDate(d.getDate() + dayOffset);
    const iso = d.toISOString().split('T')[0];

    let dayBills = 0;
    if (dayOffset > 0) {
      dayBills = upcomingBills
        .filter((b) => b.status !== 'paid' && b.dueDate === iso)
        .reduce((sum, b) => sum + Number(b.amount || 0), 0);
      const dayIncome = dayOffset === 15 ? Number(expectedIncome) : 0;
      running = running + dayIncome - avgDailySpending - dayBills;
    }

    points.push({
      day: dayOffset === 0 ? 'Today' : `+${dayOffset}d`,
      date: iso,
      projectedBalance: Math.round(running),
      billOutflow: dayBills,
    });
  }

  const endBalance = points[points.length - 1]?.projectedBalance ?? currentBalance;
  return {
    points,
    projectedEndBalance: endBalance,
    formulaSummary: `Future Balance = Current Balance (₹${Math.round(currentBalance).toLocaleString('en-IN')}) + Expected Income (₹${Math.round(expectedIncome).toLocaleString('en-IN')}) - Predicted Expenses (₹${Math.round(avgDailySpending * days).toLocaleString('en-IN')})`,
  };
}

export function detectRecurringPatterns(transactions) {
  const byTitle = new Map();
  transactions.forEach((tx) => {
    if (tx.type !== 'expense') return;
    const key = tx.title.trim().toLowerCase();
    if (!byTitle.has(key)) byTitle.set(key, []);
    byTitle.get(key).push(tx);
  });

  const detected = [];
  byTitle.forEach((list) => {
    if (list.length < 2) return;
    const sorted = [...list].sort((a, b) => new Date(a.date) - new Date(b.date));
    const intervals = [];
    for (let i = 1; i < sorted.length; i += 1) {
      const diffDays = Math.round(
        (new Date(sorted[i].date) - new Date(sorted[i - 1].date)) / (1000 * 60 * 60 * 24)
      );
      intervals.push(diffDays);
    }
    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const amounts = sorted.map((t) => Number(t.amount));
    const avgAmount = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const std = computeStdDev(amounts);
    const cv = avgAmount > 0 ? std / avgAmount : 1;

    let cadence = null;
    if (avgInterval >= 5 && avgInterval <= 9) cadence = 'Weekly';
    else if (avgInterval >= 25 && avgInterval <= 35) cadence = 'Monthly';
    else if (avgInterval >= 350 && avgInterval <= 380) cadence = 'Yearly';

    if (cadence && cv <= 0.15) {
      detected.push({
        title: sorted[sorted.length - 1].title,
        category: sorted[sorted.length - 1].category,
        cadence,
        estimatedAmount: Math.round(avgAmount),
        avgIntervalDays: Math.round(avgInterval),
        occurrences: sorted.length,
        confidence: Math.min(99, Math.round((1 - cv) * 100)),
      });
    }
  });

  return detected;
}

export function generateSmartAllocationPlan({
  incomingAmount = 10000,
  unpaidBillsTotal = 2797,
  avgDailySpending = 420,
}) {
  const amount = Math.max(500, Number(incomingAmount) || 10000);
  const billsTarget = Math.min(Math.round(amount * 0.4), Math.max(Math.round(amount * 0.25), unpaidBillsTotal));
  const reserveTarget = Math.round(amount * 0.2);
  const dailyTarget = Math.min(Math.round(amount * 0.35), Math.max(Math.round(amount * 0.22), avgDailySpending * 6));
  const allocated = billsTarget + reserveTarget + dailyTarget;
  const flexibleTarget = Math.max(0, amount - allocated);

  return [
    {
      id: 'upcoming_bills',
      name: 'Upcoming Bills',
      amount: billsTarget,
      percentage: Number(((billsTarget / amount) * 100).toFixed(1)),
      color: '#002970',
      reason: `Covers ₹${unpaidBillsTotal.toLocaleString('en-IN')} in upcoming recurring commitments and prevents due-date shortfalls.`,
    },
    {
      id: 'daily_expenses',
      name: 'Daily Expenses',
      amount: dailyTarget,
      percentage: Number(((dailyTarget / amount) * 100).toFixed(1)),
      color: '#00B9F1',
      reason: `Calibrated from your statistical daily average spend (₹${avgDailySpending.toLocaleString('en-IN')}/day).`,
    },
    {
      id: 'emergency_reserve',
      name: 'Emergency Reserve',
      amount: reserveTarget,
      percentage: Number(((reserveTarget / amount) * 100).toFixed(1)),
      color: '#10B981',
      reason: `Builds your protected safety buffer (20% rule) separately from Safe-to-Spend money.`,
    },
    {
      id: 'flexible_spending',
      name: 'Flexible Spending',
      amount: flexibleTarget,
      percentage: Number(((flexibleTarget / amount) * 100).toFixed(1)),
      color: '#6366F1',
      reason: `Discretionary balance safe for shopping, dining, and weekend plans without risking bills.`,
    },
  ];
}
