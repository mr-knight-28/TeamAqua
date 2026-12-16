import React, { useEffect, useMemo, useState } from 'react';
import { History, Search, X } from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { formatINR } from '../utils/formatters';

const SOURCE_FILTERS = [
  { id: 'all', label: 'All Logs' },
  { id: 'split', label: 'Split Spends' },
  { id: 'shared', label: 'Shared & Family' },
  { id: 'expense', label: 'All Expenses' },
  { id: 'income', label: 'Income & Top-ups' },
];

export default function WalletLogHistoryModal({ open, onClose, initialWalletId = 'all' }) {
  const { state, allWalletLogs } = useWallet();
  const hidden = state.user.hideBalance;

  const [walletFilter, setWalletFilter] = useState(initialWalletId);
  const [sourceFilter, setSourceFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (open) {
      setWalletFilter(initialWalletId || 'all');
      setSourceFilter('all');
      setSearchQuery('');
    }
  }, [open, initialWalletId]);

  const countsByWallet = useMemo(() => {
    const counts = {};
    allWalletLogs.forEach((log) => {
      counts[log.walletId] = (counts[log.walletId] || 0) + 1;
    });
    return counts;
  }, [allWalletLogs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allWalletLogs.filter((log) => {
      if (walletFilter !== 'all' && log.walletId !== walletFilter) return false;
      if (sourceFilter === 'split' && log.source !== 'Split Spend') return false;
      if (
        sourceFilter === 'shared' &&
        log.source !== 'Shared Expense' &&
        log.source !== 'Family Expense'
      ) {
        return false;
      }
      if (sourceFilter === 'expense' && log.type !== 'expense') return false;
      if (sourceFilter === 'income' && log.type !== 'income') return false;

      if (!q) return true;
      return (
        log.title.toLowerCase().includes(q) ||
        log.actor.toLowerCase().includes(q) ||
        log.category.toLowerCase().includes(q) ||
        log.walletName.toLowerCase().includes(q) ||
        (log.splitName || '').toLowerCase().includes(q)
      );
    });
  }, [allWalletLogs, walletFilter, sourceFilter, searchQuery]);

  const totals = useMemo(
    () =>
      filteredLogs.reduce(
        (acc, log) => {
          if (log.type === 'income') acc.inflow += log.amount;
          else acc.outflow += log.amount;
          return acc;
        },
        { inflow: 0, outflow: 0 }
      ),
    [filteredLogs]
  );

  if (!open) return null;

  const activeWallet =
    walletFilter === 'all' ? null : state.wallets.find((w) => w.id === walletFilter);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 flex flex-col max-h-[86vh]">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0F9FF] text-[#00B9F1]">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#102A43]">
                {activeWallet ? `${activeWallet.name} — Log History` : 'Wallet Log History'}
              </h3>
              <p className="text-xs text-slate-500">
                Inspect all expenses, split spends, contributions, and transactions created per wallet
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
            aria-label="Close wallet log history"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Per-wallet quick tabs */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setWalletFilter('all')}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition border ${
              walletFilter === 'all'
                ? 'bg-[#002970] text-white border-[#002970]'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#00B9F1]'
            }`}
          >
            All Wallets ({allWalletLogs.length})
          </button>
          {state.wallets.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => setWalletFilter(w.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition border ${
                walletFilter === w.id
                  ? 'bg-[#002970] text-white border-[#002970]'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#00B9F1]'
              }`}
            >
              {w.name} ({countsByWallet[w.id] || 0})
            </button>
          ))}
        </div>

        {/* Source filter + Search */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <select
            aria-label="Filter logs by type"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#102A43]"
          >
            {SOURCE_FILTERS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>

          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reason, person, category..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs focus:border-[#00B9F1] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Totals bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2 text-xs">
          <span className="text-slate-600">
            Showing <strong className="text-[#102A43]">{filteredLogs.length}</strong>{' '}
            {filteredLogs.length === 1 ? 'log' : 'logs'}
          </span>
          <div className="flex items-center gap-4 tabular-nums">
            <span className="text-slate-600">
              Spent:{' '}
              <strong className="text-[#002970]">{formatINR(totals.outflow, hidden)}</strong>
            </span>
            {totals.inflow > 0 && (
              <span className="text-slate-600">
                Credited:{' '}
                <strong className="text-emerald-700">+{formatINR(totals.inflow, hidden)}</strong>
              </span>
            )}
          </div>
        </div>

        {/* Logs List */}
        <div className="mt-3 flex-1 overflow-y-auto space-y-2 pr-1">
          {filteredLogs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-400">
              No logs recorded for this selection yet.
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div
                key={`${log.walletId}-${log.id}`}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-bold text-[#102A43] break-words">{log.title}</p>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                    <span className="rounded-md bg-[#F0F9FF] border border-[#BAE6FD] px-1.5 py-0.5 font-semibold text-[#002970]">
                      {log.walletName}
                    </span>
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-600">
                      {log.source}
                    </span>
                    <span>
                      By <strong className="text-slate-700">{log.actor}</strong>
                    </span>
                    <span>•</span>
                    <span>{log.category}</span>
                    {log.date && (
                      <>
                        <span>•</span>
                        <span>{log.date}</span>
                      </>
                    )}
                  </div>
                </div>
                <span
                  className={`shrink-0 text-sm font-extrabold tabular-nums ${
                    log.type === 'income' ? 'text-emerald-700' : 'text-[#002970]'
                  }`}
                >
                  {log.type === 'income' ? '+' : '-'}
                  {formatINR(log.amount, hidden)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
