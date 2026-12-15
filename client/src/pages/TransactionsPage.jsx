import React, { useMemo, useState } from 'react';
import {
  Search,
  ArrowUpDown,
  ArrowUpRight,
  ArrowDownLeft,
  PlusCircle,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { CATEGORIES } from '../data/initialDemoData';
import { formatDate, formatINR } from '../utils/formatters';

export default function TransactionsPage({ onOpenRecordTx }) {
  const { state } = useWallet();
  const hidden = state.user.hideBalance;

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [walletFilter, setWalletFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [sortBy, setSortBy] = useState('date-desc');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = state.transactions.filter((tx) => {
      if (q && !tx.title.toLowerCase().includes(q) && !tx.category.toLowerCase().includes(q)) {
        return false;
      }
      if (categoryFilter !== 'All' && tx.category !== categoryFilter) return false;
      if (walletFilter !== 'All' && tx.walletId !== walletFilter) return false;
      if (typeFilter !== 'All' && tx.type !== typeFilter) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'date-desc') return new Date(b.date) - new Date(a.date);
      if (sortBy === 'date-asc') return new Date(a.date) - new Date(b.date);
      if (sortBy === 'amount-desc') return b.amount - a.amount;
      return a.amount - b.amount;
    });
  }, [state.transactions, search, categoryFilter, walletFilter, typeFilter, sortBy]);

  const getWalletName = (id) =>
    state.wallets.find((w) => w.id === id)?.name || 'Personal Wallet';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#00B9F1]">
            Transaction History
          </p>
          <h1 className="text-xl font-bold text-[#102A43]">
            Unified Simulated Ledger ({filtered.length})
          </h1>
        </div>

        <button
          onClick={onOpenRecordTx}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#002970] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#001f57]"
        >
          <PlusCircle className="h-4 w-4 text-[#00B9F1]" /> Record Spend / Income
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search transactions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:border-[#00B9F1] focus:outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white focus:border-[#00B9F1] focus:outline-none"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select
          value={walletFilter}
          onChange={(e) => setWalletFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white focus:border-[#00B9F1] focus:outline-none"
        >
          <option value="All">All Wallets</option>
          {state.wallets.map((w) => (
            <option key={w.id} value={w.id}>{w.name}</option>
          ))}
        </select>

        <div className="flex gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="flex-1 rounded-xl border border-slate-200 px-2.5 py-2 text-xs bg-white focus:border-[#00B9F1] focus:outline-none"
          >
            <option value="All">All Types</option>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>

          <button
            type="button"
            onClick={() =>
              setSortBy((s) =>
                s === 'date-desc'
                  ? 'amount-desc'
                  : s === 'amount-desc'
                  ? 'amount-asc'
                  : 'date-desc'
              )
            }
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-600 hover:border-[#00B9F1]"
            title="Toggle sort"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4">Transaction Title</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Wallet</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-10 text-center text-slate-400">
                    No transactions match the selected filters.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#F0F9FF]/40 transition">
                    <td className="py-3 px-4 font-semibold text-[#102A43]">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                            tx.type === 'income'
                              ? 'bg-emerald-50 text-emerald-600'
                              : 'bg-slate-100 text-[#002970]'
                          }`}
                        >
                          {tx.type === 'income' ? (
                            <ArrowDownLeft className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          )}
                        </span>
                        {tx.title}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {tx.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">{formatDate(tx.date)}</td>
                    <td className="py-3 px-4 text-slate-600">{getWalletName(tx.walletId)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          tx.type === 'income'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-bold tabular-nums ${
                        tx.type === 'income' ? 'text-emerald-600' : 'text-[#102A43]'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '−'}
                      {formatINR(tx.amount, hidden)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
