import React, { useMemo, useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import {
  Layers,
  Plus,
  Trash2,
  Shield,
  Pencil,
  Receipt,
  Search,
  AlertTriangle,
  X,
  Minus,
  History,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { formatINR } from '../utils/formatters';
import ConfirmModal from '../components/ConfirmModal';
import WalletLogHistoryModal from '../components/WalletLogHistoryModal';
import { SPLIT_CATEGORIES } from '../data/initialDemoData';

const SPLIT_COLORS = ['#002970', '#00B9F1', '#10B981', '#6366F1', '#F59E0B', '#EC4899'];

export default function MoneySplitPage({ onOpenCreateSplit }) {
  const {
    state,
    personalWallet,
    allWalletLogs,
    updateSplit,
    spendFromSplit,
    deleteSplit,
  } = useWallet();

  const hidden = state.user.hideBalance;
  const [walletFilter, setWalletFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [logHistoryOpen, setLogHistoryOpen] = useState(false);

  const [splitToDelete, setSplitToDelete] = useState(null);
  const [editingSplit, setEditingSplit] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    amount: '',
    walletId: '',
    category: 'Shopping',
    description: '',
  });

  const [spendingSplit, setSpendingSplit] = useState(null);
  const [spendAmount, setSpendAmount] = useState('');
  const [spendNote, setSpendNote] = useState('');

  // Splits belonging to the selected wallet scope (used for distribution & balance math)
  const scopedSplits = useMemo(() => {
    if (walletFilter === 'all') return state.splits;
    return state.splits.filter((s) => s.walletId === walletFilter);
  }, [state.splits, walletFilter]);

  // Filtered splits displayed in the grid
  const visibleSplits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedSplits.filter((s) => {
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        (s.description || '').toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [scopedSplits, categoryFilter, searchQuery]);

  // Wallet balance for the selected scope
  const scopeBalance = useMemo(() => {
    if (walletFilter !== 'all') {
      return state.wallets.find((w) => w.id === walletFilter)?.balance || 0;
    }
    if (state.splits.length === 0) return personalWallet?.balance || 0;
    const referencedIds = new Set(state.splits.map((s) => s.walletId || personalWallet?.id));
    return state.wallets
      .filter((w) => referencedIds.has(w.id))
      .reduce((sum, w) => sum + Number(w.balance || 0), 0);
  }, [walletFilter, state.wallets, state.splits, personalWallet]);

  const scopeAllocated = useMemo(
    () => scopedSplits.reduce((sum, s) => sum + Number(s.amount || 0), 0),
    [scopedSplits]
  );

  const scopeEmergency = useMemo(
    () =>
      scopedSplits
        .filter((s) => s.isEmergency || s.category === 'Emergency Fund')
        .reduce((sum, s) => sum + Number(s.amount || 0), 0),
    [scopedSplits]
  );

  const unallocated = Math.max(0, scopeBalance - scopeAllocated);
  const overAllocatedBy = Math.max(0, scopeAllocated - scopeBalance);
  const allocatedPct =
    scopeBalance > 0 ? Math.min(100, Math.round((scopeAllocated / scopeBalance) * 100)) : 0;

  const chartData = useMemo(
    () => [
      ...scopedSplits.map((s, idx) => ({
        id: s.id,
        name: s.name,
        value: s.amount,
        color: SPLIT_COLORS[idx % SPLIT_COLORS.length],
      })),
      ...(unallocated > 0
        ? [{ id: 'unallocated', name: 'Unallocated Available', value: unallocated, color: '#E2E8F0' }]
        : []),
    ],
    [scopedSplits, unallocated]
  );

  const chartTotal = useMemo(
    () => chartData.reduce((sum, item) => sum + Number(item.value || 0), 0),
    [chartData]
  );

  // Per-wallet unallocated lookup for quick +₹500 adjustments
  const unallocatedByWallet = useMemo(() => {
    const map = {};
    state.wallets.forEach((w) => {
      const allocated = state.splits
        .filter((s) => s.walletId === w.id)
        .reduce((sum, s) => sum + Number(s.amount || 0), 0);
      map[w.id] = Math.max(0, Number(w.balance || 0) - allocated);
    });
    return map;
  }, [state.wallets, state.splits]);

  const openEditModal = (split) => {
    setEditingSplit(split);
    setEditForm({
      name: split.name,
      amount: String(split.amount),
      walletId: split.walletId || personalWallet?.id || '',
      category: split.category || 'Shopping',
      description: split.description || '',
    });
  };

  const openSpendModal = (split) => {
    setSpendingSplit(split);
    setSpendAmount(split.amount > 0 ? String(Math.min(500, split.amount)) : '');
    setSpendNote('');
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!editingSplit || !editForm.name.trim() || Number(editForm.amount) <= 0) return;
    updateSplit({
      id: editingSplit.id,
      name: editForm.name,
      amount: editForm.amount,
      walletId: editForm.walletId,
      category: editForm.category,
      description: editForm.description,
    });
    setEditingSplit(null);
  };

  const handleSpendSubmit = (e) => {
    e.preventDefault();
    if (!spendingSplit || Number(spendAmount) <= 0) return;
    spendFromSplit({
      splitId: spendingSplit.id,
      amount: spendAmount,
      note: spendNote,
    });
    setSpendingSplit(null);
  };

  const scopedLogCount = useMemo(() => {
    if (walletFilter === 'all') return allWalletLogs.length;
    return allWalletLogs.filter((l) => l.walletId === walletFilter).length;
  }, [allWalletLogs, walletFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#00B9F1]">Money Split</p>
          <h1 className="text-xl font-bold text-[#102A43]">
            Purpose-Driven Wallet Allocations
          </h1>
          <p className="text-xs text-slate-500">
            Divide available money into dedicated buckets, adjust amounts anytime, or log spending directly from a split.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLogHistoryOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#002970] hover:border-[#00B9F1] hover:text-[#00B9F1] transition shadow-sm"
          >
            <History className="h-4 w-4 text-[#00B9F1]" />
            Log History ({scopedLogCount})
          </button>
          <button
            onClick={onOpenCreateSplit}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#002970] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#001f57] transition shadow-sm"
          >
            <Plus className="h-4 w-4 text-[#00B9F1]" /> Create Split
          </button>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-4">
          <p className="text-[11px] font-semibold text-slate-500">
            {walletFilter === 'all' ? 'Scoped Wallet Balance' : 'Wallet Balance'}
          </p>
          <p className="mt-1 text-xl font-extrabold text-[#102A43] tabular-nums">
            {formatINR(scopeBalance, hidden)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {scopedSplits.length} active {scopedSplits.length === 1 ? 'bucket' : 'buckets'}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold text-slate-500">Total Allocated</p>
            <span className="rounded-full bg-[#F0F9FF] px-2 py-0.5 text-[10px] font-bold text-[#002970] tabular-nums">
              {allocatedPct}%
            </span>
          </div>
          <p className="mt-1 text-xl font-extrabold text-[#002970] tabular-nums">
            {formatINR(scopeAllocated, hidden)}
          </p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                overAllocatedBy > 0 ? 'bg-amber-500' : 'bg-[#00B9F1]'
              }`}
              style={{ width: `${allocatedPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-4">
          <p className="text-[11px] font-semibold text-slate-500">
            {overAllocatedBy > 0 ? 'Over-Allocated' : 'Remaining Unsplit'}
          </p>
          <p
            className={`mt-1 text-xl font-extrabold tabular-nums ${
              overAllocatedBy > 0 ? 'text-amber-600' : 'text-emerald-700'
            }`}
          >
            {formatINR(overAllocatedBy > 0 ? overAllocatedBy : unallocated, hidden)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {overAllocatedBy > 0 ? 'Exceeds wallet balance' : 'Available to assign'}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold text-slate-500">Protected Reserve</p>
            <Shield className="h-3.5 w-3.5 text-emerald-600" />
          </div>
          <p className="mt-1 text-xl font-extrabold text-emerald-700 tabular-nums">
            {formatINR(scopeEmergency, hidden)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">Excluded from spendability</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200/80 px-4 py-3 shadow-card">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter splits by wallet"
            value={walletFilter}
            onChange={(e) => setWalletFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#102A43] focus:border-[#00B9F1] focus:outline-none"
          >
            <option value="all">All Wallets ({state.splits.length})</option>
            {state.wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter splits by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#102A43] focus:border-[#00B9F1] focus:outline-none"
          >
            <option value="all">All Categories</option>
            {SPLIT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full sm:w-60">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search splits or notes..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs focus:border-[#00B9F1] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Overview & Chart + Active Splits */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#102A43]">Percentage Distribution</h2>
            <span className="text-[11px] font-semibold text-slate-400">
              {walletFilter === 'all'
                ? 'Combined Scope'
                : state.wallets.find((w) => w.id === walletFilter)?.name}
            </span>
          </div>

          <div className="relative h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={84}
                  paddingAngle={2}
                >
                  {chartData.map((item) => (
                    <Cell key={item.id} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => formatINR(val, hidden)} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold text-[#002970] tabular-nums">
                {allocatedPct}%
              </span>
              <span className="text-[11px] font-medium text-slate-400">Allocated</span>
            </div>
          </div>

          {overAllocatedBy > 0 && (
            <div className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Splits exceed wallet balance by <strong>{formatINR(overAllocatedBy, hidden)}</strong>. Adjust or remove a bucket to balance.
              </span>
            </div>
          )}

          {/* Color-coded Breakdown Legend */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            {chartData.map((item) => {
              const share = chartTotal > 0 ? Math.round((item.value / chartTotal) * 100) : 0;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate font-medium text-slate-700">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="font-bold text-[#102A43]">{formatINR(item.value, hidden)}</span>
                    <span className="w-9 text-right text-[11px] text-slate-400">{share}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Splits List */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {visibleSplits.length === 0 ? (
            <div className="sm:col-span-2 rounded-2xl bg-white border border-dashed border-slate-300 p-10 text-center">
              <Layers className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-600">
                {state.splits.length === 0
                  ? 'No active splits yet'
                  : 'No splits match your current filter'}
              </p>
              <button
                onClick={onOpenCreateSplit}
                className="mt-3 rounded-xl bg-[#00B9F1] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00a2d4] transition"
              >
                {state.splits.length === 0 ? 'Create First Split' : 'Create New Split'}
              </button>
            </div>
          ) : (
            visibleSplits.map((split) => {
              const colorIdx = state.splits.findIndex((s) => s.id === split.id);
              const wallet = state.wallets.find((w) => w.id === split.walletId) || personalWallet;
              const pct =
                wallet && wallet.balance > 0
                  ? Math.min(100, Math.round((split.amount / wallet.balance) * 100))
                  : 0;
              const color = SPLIT_COLORS[(colorIdx >= 0 ? colorIdx : 0) % SPLIT_COLORS.length];
              const walletUnsplit = unallocatedByWallet[wallet?.id] ?? 0;

              return (
                <div
                  key={split.id}
                  className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#F0F9FF] px-2 py-0.5 text-[10px] font-bold text-[#002970]">
                          {split.isEmergency && <Shield className="h-3 w-3 text-emerald-600" />}
                          {split.category}
                        </span>
                        <h3 className="mt-1.5 text-sm font-bold text-[#102A43] truncate">
                          {split.name}
                        </h3>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(split)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-[#F0F9FF] hover:text-[#002970] transition"
                          title="Edit split"
                          aria-label={`Edit ${split.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openSpendModal(split)}
                          disabled={split.amount <= 0}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-40 transition"
                          title="Log spend from this split"
                          aria-label={`Log spend from ${split.name}`}
                        >
                          <Receipt className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSplitToDelete(split)}
                          className="rounded-lg p-1.5 text-slate-300 hover:bg-red-50 hover:text-red-500 transition"
                          title="Delete split"
                          aria-label={`Delete ${split.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 flex items-baseline justify-between gap-2">
                      <p className="text-2xl font-extrabold text-[#002970] tabular-nums">
                        {formatINR(split.amount, hidden)}
                      </p>
                      {(split.spent || 0) > 0 && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 tabular-nums">
                          Spent {formatINR(split.spent, hidden)}
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-xs text-slate-500">
                      {split.description || `Allocated from ${wallet?.name}`}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    <div>
                      <div className="flex justify-between text-[11px] font-semibold text-slate-500 mb-1">
                        <span>{wallet?.name}</span>
                        <span>{pct}% of balance</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, backgroundColor: color }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={split.amount <= 500}
                          onClick={() =>
                            updateSplit({
                              id: split.id,
                              amount: Math.max(1, split.amount - 500),
                            })
                          }
                          className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition"
                        >
                          <Minus className="h-3 w-3" /> ₹500
                        </button>
                        <button
                          type="button"
                          disabled={walletUnsplit <= 0}
                          onClick={() =>
                            updateSplit({
                              id: split.id,
                              amount: split.amount + Math.min(500, walletUnsplit),
                            })
                          }
                          className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-[#002970] hover:border-[#00B9F1] hover:bg-[#F0F9FF] disabled:opacity-40 transition"
                        >
                          <Plus className="h-3 w-3 text-[#00B9F1]" /> ₹500
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={split.amount <= 0}
                        onClick={() => openSpendModal(split)}
                        className="text-[11px] font-semibold text-[#00B9F1] hover:text-[#002970] disabled:opacity-40 transition"
                      >
                        Log Spend →
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Edit Split Modal */}
      {editingSplit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0F9FF] text-[#00B9F1]">
                  <Pencil className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#102A43]">Edit Money Split</h3>
                  <p className="text-xs text-slate-500">Update bucket details or allocation</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingSplit(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Split Name</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00B9F1] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Source Wallet</label>
                  <select
                    value={editForm.walletId}
                    onChange={(e) => setEditForm((f) => ({ ...f, walletId: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-[#00B9F1] focus:outline-none"
                  >
                    {state.wallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({formatINR(w.balance, hidden)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
                  <select
                    value={editForm.category}
                    onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-[#00B9F1] focus:outline-none"
                  >
                    {SPLIT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Allocated Amount (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={editForm.amount}
                  onChange={(e) => setEditForm((f) => ({ ...f, amount: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm tabular-nums focus:border-[#00B9F1] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Purpose / Note</label>
                <input
                  type="text"
                  placeholder="Optional description..."
                  value={editForm.description}
                  onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00B9F1] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingSplit(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#002970] px-4 py-2 text-sm font-semibold text-white hover:bg-[#001f57]"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Spend from Split Modal */}
      {spendingSplit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Receipt className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#102A43]">Log Spend from Split</h3>
                  <p className="text-xs text-slate-500">
                    {spendingSplit.name} • Available {formatINR(spendingSplit.amount, hidden)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSpendingSplit(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSpendSubmit} className="mt-4 space-y-3.5">
              {spendingSplit.isEmergency && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
                  This is a protected <strong>Emergency Reserve</strong> bucket. Logging a spend reduces both your reserve and wallet balance.
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Amount Spent (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  max={spendingSplit.amount}
                  required
                  value={spendAmount}
                  onChange={(e) => setSpendAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm tabular-nums focus:border-[#00B9F1] focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[25, 50, 100].map((pct) => {
                    const preset = Math.max(1, Math.round((pct / 100) * spendingSplit.amount));
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setSpendAmount(String(preset))}
                        className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-[#F0F9FF] hover:text-[#002970]"
                      >
                        {pct === 100 ? `All (${formatINR(preset, hidden)})` : `${pct}% (${formatINR(preset, hidden)})`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  maxLength={100}
                  placeholder="e.g. Groceries, Metro reload, Books..."
                  value={spendNote}
                  onChange={(e) => setSpendNote(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00B9F1] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSpendingSplit(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#00B9F1] px-4 py-2 text-sm font-semibold text-white hover:bg-[#00a2d4]"
                >
                  Confirm Spend
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <WalletLogHistoryModal
        open={logHistoryOpen}
        onClose={() => setLogHistoryOpen(false)}
        initialWalletId={walletFilter}
      />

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
