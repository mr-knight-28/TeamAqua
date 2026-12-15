import React, { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Check, SlidersHorizontal, XCircle, Sparkles, RefreshCw } from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { formatINR } from '../utils/formatters';

export default function SmartAllocationSection() {
  const {
    state,
    smartAllocationBuckets,
    simulateIncomingAllocation,
    applyAllocationPlan,
    rejectSmartAllocation,
  } = useWallet();

  const hidden = state.user.hideBalance;
  const [simAmount, setSimAmount] = useState(String(state.smartAllocation.incomingAmount || 10000));
  const [editing, setEditing] = useState(false);
  const [draftBuckets, setDraftBuckets] = useState(smartAllocationBuckets);

  useEffect(() => {
    setDraftBuckets(smartAllocationBuckets);
  }, [smartAllocationBuckets]);

  const activeBuckets = editing ? draftBuckets : smartAllocationBuckets;
  const totalDraft = activeBuckets.reduce((s, b) => s + Number(b.amount || 0), 0);

  const handleAmountChange = (id, rawVal) => {
    const num = Math.max(0, Number(rawVal) || 0);
    setDraftBuckets((prev) => {
      const next = prev.map((b) => (b.id === id ? { ...b, amount: num } : b));
      const sum = next.reduce((s, b) => s + b.amount, 0) || 1;
      return next.map((b) => ({
        ...b,
        percentage: Number(((b.amount / sum) * 100).toFixed(1)),
      }));
    });
  };

  const statusBadge = {
    pending: 'bg-[#F0F9FF] text-[#002970] border-[#BAE6FD]',
    accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    modified: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    rejected: 'bg-slate-100 text-slate-600 border-slate-200',
  }[state.smartAllocation.status];

  return (
    <section className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#00B9F1]" />
            <p className="text-xs font-bold uppercase tracking-wider text-[#00B9F1]">
              Smart Allocation
            </p>
            <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusBadge}`}>
              {state.smartAllocation.status}
            </span>
          </div>
          <h2 className="mt-1 text-base sm:text-lg font-bold text-[#102A43]">
            AI-Recommended Distribution for Incoming Funds
          </h2>
          <p className="text-xs text-slate-500">
            Simulated only — MoneyAI never moves real money without your explicit approval.
          </p>
        </div>

        {/* Simulate incoming credit trigger */}
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
            <span className="text-xs font-semibold text-slate-500 mr-1">₹</span>
            <input
              type="number"
              min="1000"
              step="500"
              value={simAmount}
              onChange={(e) => setSimAmount(e.target.value)}
              className="w-20 bg-transparent text-xs font-bold text-[#002970] tabular-nums focus:outline-none"
              aria-label="Simulate incoming amount"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setEditing(false);
              simulateIncomingAllocation(Number(simAmount));
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] px-3 py-2 text-xs font-semibold text-[#002970] hover:bg-[#e0f2fe] transition"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#00B9F1]" />
            Simulate Credit
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Donut Chart */}
        <div className="lg:col-span-4 flex flex-col items-center justify-center">
          <div className="relative h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={activeBuckets}
                  dataKey="amount"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={84}
                  paddingAngle={3}
                >
                  {activeBuckets.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => formatINR(value, hidden)}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[10px] font-semibold uppercase text-slate-400">Plan Total</span>
              <span className="text-lg font-extrabold text-[#002970] tabular-nums">
                {formatINR(totalDraft, hidden)}
              </span>
            </div>
          </div>
        </div>

        {/* Allocation Cards + Progress Bars */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {activeBuckets.map((bucket) => (
            <div
              key={bucket.id}
              className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 hover:border-[#00B9F1]/60 transition"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: bucket.color }}
                  />
                  <span className="text-xs font-bold text-[#102A43]">{bucket.name}</span>
                </div>
                <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-[#002970] border border-slate-200 tabular-nums">
                  {bucket.percentage}%
                </span>
              </div>

              <div className="mt-2 flex items-baseline justify-between">
                {editing ? (
                  <div className="w-full space-y-1.5">
                    <input
                      type="range"
                      min="0"
                      max={Math.max(10000, state.smartAllocation.incomingAmount)}
                      step="100"
                      value={bucket.amount}
                      onChange={(e) => handleAmountChange(bucket.id, e.target.value)}
                      className="w-full accent-[#00B9F1]"
                    />
                    <div className="flex justify-between text-xs font-bold text-[#002970] tabular-nums">
                      <span>Adjust:</span>
                      <span>{formatINR(bucket.amount, hidden)}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-lg font-extrabold text-[#002970] tabular-nums">
                    {formatINR(bucket.amount, hidden)}
                  </p>
                )}
              </div>

              <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, bucket.percentage)}%`,
                    backgroundColor: bucket.color,
                  }}
                />
              </div>

              <p className="mt-2 text-[11px] text-slate-500 leading-snug">{bucket.reason}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Approval Action Bar */}
      <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          {editing
            ? `Modified total: ${formatINR(totalDraft, hidden)}. Click Approve Modified Plan to credit & allocate.`
            : 'Review the recommended breakdown and approve to apply to your simulated Personal Wallet.'}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setEditing(false);
              rejectSmartAllocation();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition"
          >
            <XCircle className="h-3.5 w-3.5" />
            Reject Recommendations
          </button>

          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] px-3.5 py-2 text-xs font-semibold text-[#002970] hover:bg-[#e0f2fe] transition"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#00B9F1]" />
            {editing ? 'Cancel Edit' : 'Modify Allocation'}
          </button>

          <button
            type="button"
            onClick={() => {
              applyAllocationPlan(activeBuckets, editing ? 'modified' : 'accepted');
              setEditing(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#002970] px-4 py-2 text-xs font-semibold text-white hover:bg-[#001f57] transition shadow-sm"
          >
            <Check className="h-3.5 w-3.5 text-[#00B9F1]" />
            {editing ? 'Approve Modified Plan' : 'Accept Recommendations'}
          </button>
        </div>
      </div>
    </section>
  );
}
