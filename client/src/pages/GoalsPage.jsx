import React, { useState } from 'react';
import { Shield, Target, Plus, Trash2, ArrowUpRight, ShieldAlert } from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { formatDate, formatINR } from '../utils/formatters';
import { SPLIT_CATEGORIES } from '../data/initialDemoData';
import ConfirmModal from '../components/ConfirmModal';

export default function GoalsPage() {
  const {
    state,
    emergencyReserve,
    allocateToEmergencyReserve,
    withdrawEmergencyReserve,
    updateEmergencyTarget,
    addGoal,
    contributeToGoal,
    deleteGoal,
  } = useWallet();

  const hidden = state.user.hideBalance;
  const reserveTarget = state.settings.emergencyReserveTarget || 15000;
  const reservePct = Math.min(100, Math.round((emergencyReserve / reserveTarget) * 100));

  const [reserveAddAmt, setReserveAddAmt] = useState('1000');
  const [targetInput, setTargetInput] = useState(String(reserveTarget));
  const [withdrawAmt, setWithdrawAmt] = useState('1000');
  const [confirmWithdrawOpen, setConfirmWithdrawOpen] = useState(false);

  // New goal form
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('25000');
  const [goalCurrent, setGoalCurrent] = useState('2000');
  const [goalMonthly, setGoalMonthly] = useState('3000');
  const [goalCategory, setGoalCategory] = useState('Travel');
  const [goalToDelete, setGoalToDelete] = useState(null);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#00B9F1]">
          Emergency Reserve &amp; Savings Goals
        </p>
        <h1 className="text-xl font-bold text-[#102A43]">
          Protected Safety Buffer &amp; Long-Term Targets
        </h1>
      </div>

      {/* Emergency Reserve Section */}
      <section className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#102A43]">Emergency Reserve Wallet</h2>
              <p className="text-xs text-slate-500">
                Kept separate from Safe-to-Spend calculations. Withdrawals require extra confirmation.
              </p>
            </div>
          </div>

          <div className="text-right">
            <p className="text-xs text-slate-500">Current Reserve</p>
            <p className="text-2xl font-extrabold text-emerald-700 tabular-nums">
              {formatINR(emergencyReserve, hidden)}
              <span className="text-xs font-semibold text-slate-400 ml-1">
                / {formatINR(reserveTarget, hidden)}
              </span>
            </p>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1.5">
            <span>Progress toward Emergency Target</span>
            <span>{reservePct}%</span>
          </div>
          <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${reservePct}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {/* Allocate to Reserve */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              allocateToEmergencyReserve(Number(reserveAddAmt));
            }}
            className="rounded-xl bg-emerald-50/50 border border-emerald-200 p-3.5 space-y-2"
          >
            <p className="text-xs font-bold text-emerald-900">Allocate to Reserve</p>
            <div className="flex gap-2">
              <input
                type="number"
                min="100"
                value={reserveAddAmt}
                onChange={(e) => setReserveAddAmt(e.target.value)}
                className="flex-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs tabular-nums"
              />
              <button
                type="submit"
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Allocate
              </button>
            </div>
          </form>

          {/* Update Target */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateEmergencyTarget(Number(targetInput));
            }}
            className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2"
          >
            <p className="text-xs font-bold text-[#102A43]">Set Reserve Target (₹)</p>
            <div className="flex gap-2">
              <input
                type="number"
                min="1000"
                step="500"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs tabular-nums"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#002970] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Update
              </button>
            </div>
          </form>

          {/* Protected Withdrawal */}
          <div className="rounded-xl bg-amber-50/60 border border-amber-200 p-3.5 space-y-2">
            <p className="text-xs font-bold text-amber-900 flex items-center gap-1">
              <ShieldAlert className="h-3.5 w-3.5" /> Emergency Withdrawal
            </p>
            <div className="flex gap-2">
              <input
                type="number"
                min="100"
                max={emergencyReserve}
                value={withdrawAmt}
                onChange={(e) => setWithdrawAmt(e.target.value)}
                className="flex-1 rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-xs tabular-nums"
              />
              <button
                type="button"
                disabled={emergencyReserve <= 0}
                onClick={() => setConfirmWithdrawOpen(true)}
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-40"
              >
                Unlock
              </button>
            </div>
          </div>
        </div>

        {/* Reserve History */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
            Reserve Transaction History
          </h3>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {state.emergencyHistory.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
              >
                <span>
                  <strong className="text-[#102A43]">{item.title}</strong>{' '}
                  <span className="text-slate-400">• {formatDate(item.date)}</span>
                </span>
                <span
                  className={`font-bold tabular-nums ${
                    item.type === 'credit' ? 'text-emerald-600' : 'text-amber-700'
                  }`}
                >
                  {item.type === 'credit' ? '+' : '−'}
                  {formatINR(item.amount, hidden)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Savings Goals Grid + Create Goal */}
      <section className="space-y-4">
        <h2 className="text-base font-bold text-[#102A43] flex items-center gap-2">
          <Target className="h-5 w-5 text-[#00B9F1]" /> Savings Goals
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {state.goals.map((goal) => {
            const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
            const monthsLeft =
              remaining === 0
                ? 0
                : goal.monthlyContribution > 0
                ? Math.ceil(remaining / goal.monthlyContribution)
                : null;

            return (
              <div
                key={goal.id}
                className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="rounded-md bg-[#F0F9FF] px-2 py-0.5 text-[10px] font-bold text-[#002970]">
                        {goal.category}
                      </span>
                      <h3 className="mt-1.5 text-base font-bold text-[#102A43]">{goal.title}</h3>
                    </div>
                    <button
                      onClick={() => setGoalToDelete(goal)}
                      className="rounded-lg p-1 text-slate-300 hover:bg-red-50 hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between">
                    <span className="text-xl font-extrabold text-[#002970] tabular-nums">
                      {formatINR(goal.currentAmount, hidden)}
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      of {formatINR(goal.targetAmount, hidden)}
                    </span>
                  </div>

                  <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#00B9F1]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="mt-2 flex justify-between text-[11px] text-slate-500">
                    <span>{pct}% complete</span>
                    <span>Remaining: {formatINR(remaining, hidden)}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {monthsLeft === 0
                      ? 'Goal achieved!'
                      : monthsLeft
                      ? `Est. completion: ~${monthsLeft} mo at ${formatINR(goal.monthlyContribution)}/mo`
                      : 'Set monthly savings to estimate completion'}
                  </p>
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => contributeToGoal(goal.id, 1000)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-[#002970] py-2 text-xs font-semibold text-white hover:bg-[#001f57]"
                  >
                    +₹1,000 <ArrowUpRight className="h-3.5 w-3.5 text-[#00B9F1]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => contributeToGoal(goal.id, 2500)}
                    className="rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] px-3 py-2 text-xs font-semibold text-[#002970] hover:bg-[#e0f2fe]"
                  >
                    +₹2,500
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Create Goal Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!goalTitle.trim()) return;
            addGoal({
              title: goalTitle,
              targetAmount: goalTarget,
              currentAmount: goalCurrent,
              monthlyContribution: goalMonthly,
              category: goalCategory,
            });
            setGoalTitle('');
          }}
          className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5"
        >
          <h3 className="text-sm font-bold text-[#102A43] flex items-center gap-1.5 mb-3">
            <Plus className="h-4 w-4 text-[#00B9F1]" /> Create New Savings Goal
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <input
              type="text"
              required
              placeholder="Goal title (e.g., Bike)"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              type="number"
              min="500"
              required
              placeholder="Target ₹"
              value={goalTarget}
              onChange={(e) => setGoalTarget(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs tabular-nums"
            />
            <input
              type="number"
              min="0"
              placeholder="Initial ₹"
              value={goalCurrent}
              onChange={(e) => setGoalCurrent(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs tabular-nums"
            />
            <select
              value={goalCategory}
              onChange={(e) => setGoalCategory(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
            >
              {SPLIT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <button
              type="submit"
              className="rounded-xl bg-[#00B9F1] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00a2d4]"
            >
              Add Goal
            </button>
          </div>
        </form>
      </section>

      <ConfirmModal
        open={confirmWithdrawOpen}
        variant="warning"
        title="Unlock Emergency Reserve?"
        message={`Emergency Reserves are protected from everyday spending. Confirm withdrawing ${formatINR(withdrawAmt)} for an urgent need.`}
        confirmLabel="Confirm Withdrawal"
        onCancel={() => setConfirmWithdrawOpen(false)}
        onConfirm={() => {
          withdrawEmergencyReserve(Number(withdrawAmt), 'Confirmed Emergency Withdrawal');
          setConfirmWithdrawOpen(false);
        }}
      />

      <ConfirmModal
        open={Boolean(goalToDelete)}
        title="Delete Savings Goal?"
        message={goalToDelete ? `Remove "${goalToDelete.title}" from your goals list?` : ''}
        confirmLabel="Delete Goal"
        onCancel={() => setGoalToDelete(null)}
        onConfirm={() => {
          if (goalToDelete) deleteGoal(goalToDelete.id);
          setGoalToDelete(null);
        }}
      />
    </div>
  );
}
