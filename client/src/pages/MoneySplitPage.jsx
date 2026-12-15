import React, { useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Layers, Plus, Trash2, Shield } from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { formatINR } from '../utils/formatters';
import ConfirmModal from '../components/ConfirmModal';

const SPLIT_COLORS = ['#002970', '#00B9F1', '#10B981', '#6366F1', '#F59E0B', '#EC4899'];

export default function MoneySplitPage({ onOpenCreateSplit }) {
  const {
    state,
    personalWallet,
    totalAllocatedSplits,
    deleteSplit,
  } = useWallet();

  const hidden = state.user.hideBalance;
  const [splitToDelete, setSplitToDelete] = useState(null);

  const baseBalance = personalWallet?.balance || 0;
  const unallocated = Math.max(0, baseBalance - totalAllocatedSplits);

  const chartData = [
    ...state.splits.map((s, idx) => ({
      name: s.name,
      value: s.amount,
      color: SPLIT_COLORS[idx % SPLIT_COLORS.length],
    })),
    ...(unallocated > 0
      ? [{ name: 'Unallocated Available', value: unallocated, color: '#E2E8F0' }]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#00B9F1]">Money Split</p>
          <h1 className="text-xl font-bold text-[#102A43]">
            Purpose-Driven Wallet Allocations
          </h1>
          <p className="text-xs text-slate-500">
            Divide available money into dedicated purposes. Deleting a split returns funds to your available balance.
          </p>
        </div>

        <button
          onClick={onOpenCreateSplit}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#002970] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#001f57]"
        >
          <Plus className="h-4 w-4 text-[#00B9F1]" /> Create Split
        </button>
      </div>

      {/* Overview & Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 shadow-card p-5">
          <h2 className="text-sm font-bold text-[#102A43] mb-2">Percentage Distribution</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={2}
                >
                  {chartData.map((item, idx) => (
                    <Cell key={idx} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => formatINR(val, hidden)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
            <div>
              <p className="text-slate-500">Total Allocated</p>
              <p className="text-base font-extrabold text-[#002970] tabular-nums">
                {formatINR(totalAllocatedSplits, hidden)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Remaining Unsplit</p>
              <p className="text-base font-extrabold text-emerald-700 tabular-nums">
                {formatINR(unallocated, hidden)}
              </p>
            </div>
          </div>
        </div>

        {/* Active Splits List */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {state.splits.length === 0 ? (
            <div className="sm:col-span-2 rounded-2xl bg-white border border-dashed border-slate-300 p-10 text-center">
              <Layers className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-600">No active splits yet</p>
              <button
                onClick={onOpenCreateSplit}
                className="mt-3 rounded-xl bg-[#00B9F1] px-4 py-2 text-xs font-semibold text-white"
              >
                Create First Split
              </button>
            </div>
          ) : (
            state.splits.map((split, idx) => {
              const wallet = state.wallets.find((w) => w.id === split.walletId) || personalWallet;
              const pct =
                wallet && wallet.balance > 0
                  ? Math.min(100, Math.round((split.amount / wallet.balance) * 100))
                  : 0;
              const color = SPLIT_COLORS[idx % SPLIT_COLORS.length];

              return (
                <div
                  key={split.id}
                  className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#F0F9FF] px-2 py-0.5 text-[10px] font-bold text-[#002970]">
                          {split.isEmergency && <Shield className="h-3 w-3 text-emerald-600" />}
                          {split.category}
                        </span>
                        <h3 className="mt-1.5 text-sm font-bold text-[#102A43]">{split.name}</h3>
                      </div>
                      <button
                        onClick={() => setSplitToDelete(split)}
                        className="rounded-lg p-1.5 text-slate-300 hover:bg-red-50 hover:text-red-500 transition"
                        title="Delete split"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <p className="mt-2 text-2xl font-extrabold text-[#002970] tabular-nums">
                      {formatINR(split.amount, hidden)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {split.description || `Allocated from ${wallet?.name}`}
                    </p>
                  </div>

                  <div className="mt-4">
                    <div className="flex justify-between text-[11px] font-semibold text-slate-500 mb-1">
                      <span>{wallet?.name}</span>
                      <span>{pct}% of balance</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: color }}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(splitToDelete)}
        title="Delete Money Split?"
        message={
          splitToDelete
            ? `Removing "${splitToDelete.name}" returns ${formatINR(splitToDelete.amount)} to your unallocated balance.`
            : ''
        }
        confirmLabel="Drop Split"
        onCancel={() => setSplitToDelete(null)}
        onConfirm={() => {
          if (splitToDelete) deleteSplit(splitToDelete.id);
          setSplitToDelete(null);
        }}
      />
    </div>
  );
}
