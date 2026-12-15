import React from 'react';
import { Zap, TrendingDown, Clock, ArrowUpRight } from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { formatINR } from '../utils/formatters';

export default function SmartReloadCard({ onOpenReload }) {
  const { state, reloadPrediction } = useWallet();
  const hidden = state.user.hideBalance;

  return (
    <section
      className={`rounded-2xl border p-5 shadow-card transition ${
        reloadPrediction.isLowSoon
          ? 'bg-amber-50/70 border-amber-200'
          : 'bg-white border-slate-200/80'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#002970] text-[#00B9F1]">
              <Zap className="h-4 w-4" />
            </span>
            <p className="text-xs font-bold uppercase tracking-wider text-[#002970]">
              Smart Reload Prediction
            </p>
            {reloadPrediction.isLowSoon && (
              <span className="rounded-full bg-amber-100 border border-amber-300 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                Action Recommended
              </span>
            )}
          </div>
          <p className="text-sm font-semibold text-[#102A43]">{reloadPrediction.message}</p>
          <p className="text-xs text-slate-500">
            Computed via deterministic WMA + Exponential Smoothing (α={state.settings.smoothingAlpha}) — manual user reload only.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenReload}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#00B9F1] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#00a2d4] transition shadow-sm shrink-0"
        >
          Reload Wallet
          <ArrowUpRight className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl bg-white/90 border border-slate-200/80 p-3">
          <p className="text-[11px] text-slate-500">Current Balance</p>
          <p className="mt-0.5 text-sm font-bold text-[#102A43] tabular-nums">
            {formatINR(reloadPrediction.currentBalance, hidden)}
          </p>
        </div>
        <div className="rounded-xl bg-white/90 border border-slate-200/80 p-3">
          <p className="text-[11px] text-slate-500 flex items-center gap-1">
            <TrendingDown className="h-3 w-3 text-[#00B9F1]" /> Avg Daily Spend
          </p>
          <p className="mt-0.5 text-sm font-bold text-[#102A43] tabular-nums">
            {formatINR(reloadPrediction.avgDailySpending, hidden)}/day
          </p>
        </div>
        <div className="rounded-xl bg-white/90 border border-slate-200/80 p-3">
          <p className="text-[11px] text-slate-500 flex items-center gap-1">
            <Clock className="h-3 w-3 text-amber-600" /> Estimated Runway
          </p>
          <p className="mt-0.5 text-sm font-bold text-[#002970] tabular-nums">
            {reloadPrediction.estimatedDaysLeft} day{reloadPrediction.estimatedDaysLeft === 1 ? '' : 's'}
          </p>
        </div>
        <div className="rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] p-3">
          <p className="text-[11px] text-[#002970]">Suggested Reload</p>
          <p className="mt-0.5 text-sm font-extrabold text-[#002970] tabular-nums">
            +{formatINR(reloadPrediction.suggestedReloadAmount, hidden)}
          </p>
        </div>
      </div>
    </section>
  );
}
