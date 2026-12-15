import React from 'react';
import { ShieldCheck, AlertTriangle, AlertOctagon, Sparkles } from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { formatINR } from '../utils/formatters';

export default function SpendabilityCard({ onAskAquaman }) {
  const { state, spendability } = useWallet();
  const hidden = state.user.hideBalance;

  const badgeStyles = {
    Healthy: {
      bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      bar: 'bg-emerald-500',
      icon: ShieldCheck,
    },
    Moderate: {
      bg: 'bg-amber-50 text-amber-700 border-amber-200',
      bar: 'bg-amber-500',
      icon: AlertTriangle,
    },
    'At Risk': {
      bg: 'bg-red-50 text-red-700 border-red-200',
      bar: 'bg-red-500',
      icon: AlertOctagon,
    },
  };

  const style = badgeStyles[spendability.health] || badgeStyles.Healthy;
  const BadgeIcon = style.icon;

  return (
    <section className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#00B9F1]">
            Smart Spendability Score
          </p>
          <h2 className="mt-1 text-base sm:text-lg font-bold text-[#102A43]">
            How much money can I safely spend?
          </h2>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${style.bg}`}
        >
          <BadgeIcon className="h-3.5 w-3.5" />
          {spendability.health}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Hero Safe to Spend Number & Visual Gauge */}
        <div className="lg:col-span-5 rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD] p-5">
          <p className="text-xs font-semibold text-[#002970]">Safe to Spend Today</p>
          <p className="mt-1 text-3xl sm:text-4xl font-extrabold text-[#002970] tabular-nums tracking-tight">
            {formatINR(spendability.safeToSpend, hidden)}
          </p>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-1.5">
              <span>Uncommitted Ratio</span>
              <span className="font-bold text-[#002970] tabular-nums">{spendability.ratio}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white overflow-hidden border border-[#BAE6FD]">
              <div
                className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
                style={{ width: `${Math.min(100, Math.max(4, spendability.ratio))}%` }}
              />
            </div>
          </div>
        </div>

        {/* Formula Breakdown */}
        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3">
              <p className="text-[11px] font-medium text-slate-500">Total Balance</p>
              <p className="mt-1 text-sm sm:text-base font-bold text-[#102A43] tabular-nums">
                {formatINR(spendability.totalBalance, hidden)}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50/60 border border-amber-200/70 p-3">
              <p className="text-[11px] font-medium text-amber-800">− Commitments</p>
              <p className="mt-1 text-sm sm:text-base font-bold text-amber-900 tabular-nums">
                {formatINR(spendability.upcomingCommitments, hidden)}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50/60 border border-emerald-200/70 p-3">
              <p className="text-[11px] font-medium text-emerald-800">− Emergency</p>
              <p className="mt-1 text-sm sm:text-base font-bold text-emerald-900 tabular-nums">
                {formatINR(spendability.emergencyReserve, hidden)}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs text-slate-600 leading-relaxed">
            <span className="font-semibold text-[#002970]">Why this score: </span>
            {spendability.reason}
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
            <span className="text-[11px] text-slate-400">
              Formula: Safe to Spend = Total Balance − Upcoming Commitments − Emergency Reserve
            </span>
            {onAskAquaman && (
              <button
                onClick={() => onAskAquaman('Can I spend ₹2,000 today?')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#002970] hover:text-[#00B9F1] transition"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#00B9F1]" />
                Test purchase with Aquaman →
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
