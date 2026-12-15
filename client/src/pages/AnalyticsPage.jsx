import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { BarChart3, TrendingUp, Activity } from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { CATEGORIES } from '../data/initialDemoData';
import { formatINR } from '../utils/formatters';

const CAT_COLORS = [
  '#002970',
  '#00B9F1',
  '#10B981',
  '#6366F1',
  '#F59E0B',
  '#EC4899',
  '#0EA5E9',
  '#64748B',
];

export default function AnalyticsPage() {
  const {
    state,
    dailyExpenseSeries,
    reloadPrediction,
    futureBalanceForecast,
  } = useWallet();

  const hidden = state.user.hideBalance;
  const [timeframe, setTimeframe] = useState('daily'); // 'daily' | 'weekly' | 'monthly'

  // Daily / Weekly / Monthly spending series
  const spendingTimeSeries = useMemo(() => {
    if (timeframe === 'daily') {
      return dailyExpenseSeries.slice(-14).map((d) => ({
        label: d.label,
        expense: d.amount,
      }));
    }
    if (timeframe === 'weekly') {
      const weeks = [
        { label: 'Week 1', expense: 0 },
        { label: 'Week 2', expense: 0 },
        { label: 'Week 3', expense: 0 },
      ];
      dailyExpenseSeries.forEach((d, idx) => {
        const bucket = Math.min(2, Math.floor(idx / 7));
        weeks[bucket].expense += d.amount;
      });
      return weeks;
    }
    // Monthly summary
    const totalExp = state.transactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    return [
      { label: '2 Months Ago', expense: Math.round(totalExp * 0.82) },
      { label: 'Last Month', expense: Math.round(totalExp * 0.94) },
      { label: 'Current Month', expense: totalExp },
    ];
  }, [timeframe, dailyExpenseSeries, state.transactions]);

  // Category-wise expense breakdown
  const categoryBreakdown = useMemo(() => {
    const map = {};
    CATEGORIES.forEach((c) => { map[c] = 0; });
    state.transactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        map[t.category] = (map[t.category] || 0) + t.amount;
      });
    return Object.entries(map)
      .filter(([, amt]) => amt > 0)
      .map(([name, value], i) => ({
        name,
        value,
        color: CAT_COLORS[i % CAT_COLORS.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [state.transactions]);

  // Income vs Expenses
  const incomeVsExpense = useMemo(() => {
    const income = state.transactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expense = state.transactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    return [
      { name: 'Income', amount: income, fill: '#10B981' },
      { name: 'Expenses', amount: expense, fill: '#002970' },
    ];
  }, [state.transactions]);

  // Wallet-wise spending
  const walletSpending = useMemo(() => {
    return state.wallets.map((w) => {
      const spent = state.transactions
        .filter((t) => t.type === 'expense' && t.walletId === w.id)
        .reduce((s, t) => s + t.amount, 0);
      return { name: w.name, spent, balance: w.balance };
    });
  }, [state.wallets, state.transactions]);

  // Budget utilization from Money Splits
  const budgetUtilization = useMemo(() => {
    return state.splits
      .filter((s) => !s.isEmergency)
      .map((s) => ({
        name: s.name,
        allocated: s.amount,
        spent: s.spent || 0,
        pct: s.amount > 0 ? Math.min(100, Math.round(((s.spent || 0) / s.amount) * 100)) : 0,
      }));
  }, [state.splits]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#00B9F1]">
            Analytics &amp; Statistical Forecasting
          </p>
          <h1 className="text-xl font-bold text-[#102A43]">
            Spending Insights &amp; Deterministic Predictions
          </h1>
        </div>

        <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1">
          {['daily', 'weekly', 'monthly'].map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                timeframe === tf
                  ? 'bg-[#002970] text-white'
                  : 'text-slate-600 hover:text-[#002970]'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {/* Statistical Forecasting Metrics (No ML — Pure Math) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-4">
          <p className="text-[11px] font-semibold text-slate-500">Simple Moving Avg (7d)</p>
          <p className="mt-1 text-xl font-extrabold text-[#002970] tabular-nums">
            {formatINR(reloadPrediction.sma7, hidden)}/d
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-4">
          <p className="text-[11px] font-semibold text-slate-500">Weighted Moving Avg (7d)</p>
          <p className="mt-1 text-xl font-extrabold text-[#00B9F1] tabular-nums">
            {formatINR(reloadPrediction.wma7, hidden)}/d
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-4">
          <p className="text-[11px] font-semibold text-slate-500">
            Exponential Smoothing (α={state.settings.smoothingAlpha})
          </p>
          <p className="mt-1 text-xl font-extrabold text-[#002970] tabular-nums">
            {formatINR(reloadPrediction.emaForecast, hidden)}/d
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-4">
          <p className="text-[11px] font-semibold text-slate-500">Std. Deviation (Variability)</p>
          <p className="mt-1 text-xl font-extrabold text-amber-700 tabular-nums">
            ±{formatINR(reloadPrediction.stdDev, hidden)}
          </p>
        </div>
      </div>

      {/* Row 1: Spending Trend & Future Wallet Balance Forecast */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5">
          <h2 className="text-sm font-bold text-[#102A43] flex items-center gap-2 mb-4">
            <BarChart3 className="h-4 w-4 text-[#00B9F1]" />
            <span className="capitalize">{timeframe} Spending Trend</span>
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={spendingTimeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatINR(v, hidden)} />
                <Bar dataKey="expense" name="Expenses" fill="#00B9F1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-sm font-bold text-[#102A43] flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#00B9F1]" />
              14-Day Future Balance Prediction
            </h2>
            <span className="text-[10px] font-bold rounded-full bg-[#F0F9FF] px-2.5 py-0.5 text-[#002970]">
              Deterministic Forecast
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mb-3">
            Future Balance = Current Balance + Expected Income − Predicted Expenses − Due Bills
          </p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={futureBalanceForecast.points}>
                <defs>
                  <linearGradient id="balGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00B9F1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00B9F1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatINR(v, hidden)} />
                <Area
                  type="monotone"
                  dataKey="projectedBalance"
                  name="Projected Balance"
                  stroke="#002970"
                  strokeWidth={2.5}
                  fill="url(#balGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Row 2: Category Breakdown & Income vs Expenses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5">
          <h2 className="text-sm font-bold text-[#102A43] mb-3">Category-Wise Expense Breakdown</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={82}
                  paddingAngle={2}
                >
                  {categoryBreakdown.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatINR(v, hidden)} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5">
          <h2 className="text-sm font-bold text-[#102A43] mb-3">Income vs Expenses &amp; Wallet-Wise Spend</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incomeVsExpense}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatINR(v, hidden)} />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                  {incomeVsExpense.map((entry, idx) => (
                    <Cell key={idx} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>

            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={walletSpending} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="name" width={85} tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v) => formatINR(v, hidden)} />
                <Bar dataKey="spent" name="Spent" fill="#002970" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Budget Utilization */}
      <section className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5">
        <h2 className="text-sm font-bold text-[#102A43] flex items-center gap-2 mb-4">
          <Activity className="h-4 w-4 text-[#00B9F1]" /> Budget Utilization Across Money Splits
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {budgetUtilization.map((b) => (
            <div key={b.name} className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
              <div className="flex justify-between text-xs font-bold text-[#102A43]">
                <span>{b.name}</span>
                <span>{b.pct}%</span>
              </div>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {formatINR(b.spent, hidden)} / {formatINR(b.allocated, hidden)}
              </p>
              <div className="mt-2 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#00B9F1]"
                  style={{ width: `${b.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
