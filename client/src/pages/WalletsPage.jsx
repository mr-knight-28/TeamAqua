import React, { useMemo, useState } from 'react';
import {
  Wallet,
  Home,
  Users,
  Plus,
  Trash2,
  UserPlus,
  Receipt,
  IndianRupee,
  History,
  X,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { formatINR } from '../utils/formatters';
import ConfirmModal from '../components/ConfirmModal';
import { CATEGORIES } from '../data/initialDemoData';

export default function WalletsPage({ onOpenAddWallet }) {
  const {
    state,
    personalWallet,
    familyWallet,
    collaborativeWallets,
    totalAllocatedSplits,
    deleteWallet,
    addFamilyMember,
    allocateFamilyMember,
    recordFamilyExpense,
    recordContribution,
    recordSharedExpense,
  } = useWallet();

  const hidden = state.user.hideBalance;
  const [walletToDelete, setWalletToDelete] = useState(null);

  // Family forms
  const [memberName, setMemberName] = useState('');
  const [memberAlloc, setMemberAlloc] = useState('2500');
  const [memberLimit, setMemberLimit] = useState('3000');
  const [memberCategory, setMemberCategory] = useState('Food & Commute');
  const [famExpMember, setFamExpMember] = useState(familyWallet?.members?.[0]?.id || '');
  const [famExpTitle, setFamExpTitle] = useState('');
  const [famExpAmount, setFamExpAmount] = useState('');

  // Collab inline forms
  const [contribWalletId, setContribWalletId] = useState(collaborativeWallets[0]?.id || '');
  const [contribMemberId, setContribMemberId] = useState('');
  const [contribAmount, setContribAmount] = useState('1500');

  // Record Shared Expense form (supports all wallets + 100-char reason + log history)
  const [expenseWalletId, setExpenseWalletId] = useState(state.wallets[0]?.id || '');
  const [sharedReason, setSharedReason] = useState('');
  const [sharedAmount, setSharedAmount] = useState('');
  const [sharedCat, setSharedCat] = useState('Food');
  const [sharedPaidBy, setSharedPaidBy] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyWalletFilter, setHistoryWalletFilter] = useState('all');

  const selectedCollab =
    collaborativeWallets.find((w) => w.id === contribWalletId) || collaborativeWallets[0];

  const selectedExpenseWallet =
    state.wallets.find((w) => w.id === expenseWalletId) || state.wallets[0];

  const spenderOptions = useMemo(() => {
    if (!selectedExpenseWallet) return [state.user.name];
    const fromMembers = (selectedExpenseWallet.members || []).map((m) => m.name);
    const fromCollabs = (selectedExpenseWallet.collaborators || []).map((c) => c.name);
    const merged = Array.from(new Set([state.user.name, ...fromMembers, ...fromCollabs])).filter(Boolean);
    return merged.length > 0 ? merged : [state.user.name];
  }, [selectedExpenseWallet, state.user.name]);

  const allExpenseLogs = useMemo(() => {
    const logs = [];
    state.wallets.forEach((w) => {
      (w.sharedExpenses || []).forEach((se, idx) => {
        logs.push({
          ...se,
          reason: se.reason || se.title,
          walletId: w.id,
          walletName: w.name,
          walletType: w.type,
          category: se.category || 'Shared',
          _order: idx,
        });
      });
    });
    return logs.sort((a, b) => {
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : new Date(a.date || 0).getTime();
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : new Date(b.date || 0).getTime();
      if (bTime !== aTime) return bTime - aTime;
      return a._order - b._order;
    });
  }, [state.wallets]);

  const filteredExpenseLogs = useMemo(() => {
    if (historyWalletFilter === 'all') return allExpenseLogs;
    return allExpenseLogs.filter((log) => log.walletId === historyWalletFilter);
  }, [allExpenseLogs, historyWalletFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#00B9F1]">My Wallets</p>
          <h1 className="text-xl font-bold text-[#102A43]">
            Personal, Family &amp; Collaborated Wallets
          </h1>
        </div>
        <button
          onClick={onOpenAddWallet}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#002970] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#001f57]"
        >
          <Plus className="h-4 w-4 text-[#00B9F1]" /> Add Wallet
        </button>
      </div>

      {/* Personal Wallet Detail */}
      {personalWallet && (
        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 sm:p-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F9FF] text-[#00B9F1]">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#102A43]">{personalWallet.name}</h2>
              <p className="text-xs text-slate-500">{personalWallet.description}</p>
            </div>
            <div className="ml-auto text-right">
              <p className="text-xs text-slate-400">Balance</p>
              <p className="text-2xl font-extrabold text-[#002970] tabular-nums">
                {formatINR(personalWallet.balance, hidden)}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#F0F9FF] p-3.5">
              <p className="text-xs text-slate-600">Allocated in Splits</p>
              <p className="text-lg font-bold text-[#002970] tabular-nums">
                {formatINR(totalAllocatedSplits, hidden)}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3.5">
              <p className="text-xs text-emerald-700">Unsplit Available</p>
              <p className="text-lg font-bold text-emerald-800 tabular-nums">
                {formatINR(Math.max(0, personalWallet.balance - totalAllocatedSplits), hidden)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-xs text-slate-600">Transactions</p>
              <p className="text-lg font-bold text-[#102A43]">
                {state.transactions.filter((t) => t.walletId === personalWallet.id).length}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Family Wallet Interactive Workspace */}
      {familyWallet && (
        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Home className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#102A43]">{familyWallet.name}</h2>
                <p className="text-xs text-slate-500">
                  Manage family allowances, optional spending limits &amp; household expenses
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-xs text-slate-400">Family Balance</p>
                <p className="text-2xl font-extrabold text-[#002970] tabular-nums">
                  {formatINR(familyWallet.balance, hidden)}
                </p>
              </div>
              <button
                onClick={() => setWalletToDelete(familyWallet)}
                className="rounded-xl border border-slate-200 p-2 text-slate-400 hover:bg-red-50 hover:text-red-500"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Family Members Table */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(familyWallet.members || []).map((m) => {
              const pct =
                m.limit > 0 ? Math.min(100, Math.round((m.spent / m.limit) * 100)) : 0;
              return (
                <div
                  key={m.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-[#102A43]">{m.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {m.role} • {m.category}
                      </p>
                    </div>
                    <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-[#002970] border border-slate-200 tabular-nums">
                      Limit: {formatINR(m.limit, hidden)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">
                      Spent: <strong className="text-[#102A43]">{formatINR(m.spent, hidden)}</strong>
                    </span>
                    <span className="text-slate-600">
                      Allowance: <strong className="text-[#002970]">{formatINR(m.monthlyAllocation, hidden)}</strong>
                    </span>
                  </div>

                  <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        pct > 85 ? 'bg-red-500' : pct > 65 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        allocateFamilyMember(m.id, m.monthlyAllocation + 500, m.limit + 500)
                      }
                      className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#002970] hover:border-[#00B9F1]"
                    >
                      +₹500 Allowance
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add Family Member & Record Family Expense */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!memberName.trim()) return;
                addFamilyMember({
                  name: memberName,
                  role: 'Viewer',
                  monthlyAllocation: memberAlloc,
                  limit: memberLimit,
                  category: memberCategory,
                });
                setMemberName('');
              }}
              className="rounded-xl bg-[#F0F9FF]/60 border border-[#BAE6FD]/70 p-4 space-y-2.5"
            >
              <h4 className="text-xs font-bold text-[#002970] flex items-center gap-1.5">
                <UserPlus className="h-3.5 w-3.5 text-[#00B9F1]" /> Add Family Member
              </h4>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Member name"
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Category"
                  value={memberCategory}
                  onChange={(e) => setMemberCategory(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Allowance ₹"
                  value={memberAlloc}
                  onChange={(e) => setMemberAlloc(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Spending limit ₹"
                  value={memberLimit}
                  onChange={(e) => setMemberLimit(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#002970] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#001f57]"
              >
                Add Member
              </button>
            </form>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!famExpTitle.trim() || !famExpAmount) return;
                recordFamilyExpense({
                  memberId: famExpMember || familyWallet.members?.[0]?.id,
                  title: famExpTitle,
                  amount: famExpAmount,
                  category: 'Food',
                });
                setFamExpTitle('');
                setFamExpAmount('');
              }}
              className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5"
            >
              <h4 className="text-xs font-bold text-[#102A43] flex items-center gap-1.5">
                <Receipt className="h-3.5 w-3.5 text-[#00B9F1]" /> Track Family Expense
              </h4>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={famExpMember || familyWallet.members?.[0]?.id}
                  onChange={(e) => setFamExpMember(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                >
                  {(familyWallet.members || []).map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="Expense item"
                  value={famExpTitle}
                  onChange={(e) => setFamExpTitle(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="Amount ₹"
                  value={famExpAmount}
                  onChange={(e) => setFamExpAmount(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#00B9F1] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#00a2d4]"
              >
                Log Family Expense
              </button>
            </form>
          </div>
        </section>
      )}

      {/* Collaborated Wallets Workspace */}
      <section className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#102A43]">Collaborated Wallets</h2>
            <p className="text-xs text-slate-500">
              Record contributions, track pending shares, and log shared expenses
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {collaborativeWallets.map((cw) => (
            <div key={cw.id} className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[#002970]">{cw.name}</h3>
                  <p className="text-xs text-slate-500">{cw.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-extrabold text-[#002970] tabular-nums">
                    {formatINR(cw.balance, hidden)}
                  </span>
                  <button
                    onClick={() => setWalletToDelete(cw)}
                    className="rounded-lg p-1 text-slate-300 hover:bg-red-50 hover:text-red-500"
                    title="Delete wallet"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase text-slate-400">Contributions</p>
                {(cw.collaborators || []).map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs"
                  >
                    <span>
                      <strong>{c.name}</strong>{' '}
                      <span className="text-slate-400">({c.role})</span>
                    </span>
                    <span className="tabular-nums">
                      <strong className="text-emerald-700">{formatINR(c.contributed, hidden)}</strong>
                      {c.pending > 0 && (
                        <span className="ml-2 text-amber-600 font-semibold">
                          (Pending {formatINR(c.pending, hidden)})
                        </span>
                      )}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase text-slate-400">Recent Shared Expenses</p>
                {(cw.sharedExpenses || []).length === 0 ? (
                  <p className="text-xs text-slate-400">No shared expenses yet.</p>
                ) : (
                  (cw.sharedExpenses || []).slice(0, 3).map((se) => (
                    <div
                      key={se.id}
                      className="flex items-center justify-between text-xs border-b border-slate-100 pb-1"
                    >
                      <span>
                        {se.title} <span className="text-slate-400">by {se.paidBy}</span>
                      </span>
                      <span className="font-bold text-[#102A43] tabular-nums">
                        {formatINR(se.amount, hidden)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Quick Contribution + Shared Expense actions */}
        {(selectedCollab || selectedExpenseWallet) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
            {selectedCollab && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const targetMember =
                    contribMemberId || selectedCollab.collaborators?.[0]?.id;
                  if (!targetMember) return;
                  recordContribution({
                    walletId: selectedCollab.id,
                    collaboratorId: targetMember,
                    amount: contribAmount,
                  });
                }}
                className="rounded-xl bg-[#F0F9FF]/70 border border-[#BAE6FD] p-4 space-y-2.5"
              >
                <h4 className="text-xs font-bold text-[#002970] flex items-center gap-1.5">
                  <IndianRupee className="h-3.5 w-3.5 text-[#00B9F1]" /> Record Contribution
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={selectedCollab.id}
                    onChange={(e) => {
                      setContribWalletId(e.target.value);
                      setContribMemberId('');
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {collaborativeWallets.map((w) => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                  <select
                    value={contribMemberId || selectedCollab.collaborators?.[0]?.id || ''}
                    onChange={(e) => setContribMemberId(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {(selectedCollab.collaborators || []).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="50"
                    required
                    value={contribAmount}
                    onChange={(e) => setContribAmount(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#002970] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#001f57]"
                >
                  Add Contribution
                </button>
              </form>
            )}

            {selectedExpenseWallet && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const cleanReason = sharedReason.trim().slice(0, 100);
                  if (!cleanReason || !sharedAmount) return;
                  recordSharedExpense({
                    walletId: selectedExpenseWallet.id,
                    reason: cleanReason,
                    amount: sharedAmount,
                    paidBy: sharedPaidBy || state.user.name,
                    category: sharedCat,
                  });
                  setSharedReason('');
                  setSharedAmount('');
                }}
                className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-[#102A43]">Record Shared Expense</h4>
                  <button
                    type="button"
                    onClick={() => setHistoryOpen(true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#002970] hover:border-[#00B9F1] hover:text-[#00B9F1] transition"
                  >
                    <History className="h-3 w-3" />
                    View History ({allExpenseLogs.length})
                  </button>
                </div>

                <div className={`grid gap-2 ${spenderOptions.length > 1 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
                  <select
                    aria-label="Select wallet"
                    value={selectedExpenseWallet.id}
                    onChange={(e) => {
                      setExpenseWalletId(e.target.value);
                      setSharedPaidBy('');
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {state.wallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.type})
                      </option>
                    ))}
                  </select>

                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="Amount ₹"
                    value={sharedAmount}
                    onChange={(e) => setSharedAmount(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs tabular-nums"
                  />

                  <select
                    aria-label="Category"
                    value={sharedCat}
                    onChange={(e) => setSharedCat(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>

                  {spenderOptions.length > 1 && (
                    <select
                      aria-label="Spent by"
                      value={sharedPaidBy || state.user.name}
                      onChange={(e) => setSharedPaidBy(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    >
                      {spenderOptions.map((person) => (
                        <option key={person} value={person}>{person}</option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="text-[11px] font-medium text-slate-500">
                      Reason for spending
                    </label>
                    <span
                      className={`text-[11px] font-semibold tabular-nums ${
                        sharedReason.length >= 100
                          ? 'text-red-600'
                          : sharedReason.length >= 85
                          ? 'text-amber-600'
                          : 'text-slate-400'
                      }`}
                    >
                      {sharedReason.length}/100
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    placeholder="Reason (e.g. for food, groceries, commute, etc.)"
                    value={sharedReason}
                    onChange={(e) => setSharedReason(e.target.value.slice(0, 100))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-[#00B9F1] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#00a2d4]"
                  >
                    Log Shared Expense
                  </button>
                  <span className="text-[11px] text-slate-400">
                    Deducts from {selectedExpenseWallet.name}
                  </span>
                </div>
              </form>
            )}
          </div>
        )}
      </section>

      {/* Expense Log History Modal */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0F9FF] text-[#00B9F1]">
                  <History className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#102A43]">Expense Log History</h3>
                  <p className="text-xs text-slate-500">
                    See what everyone spent wallet funds on across all wallets
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                aria-label="Close expense log history"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <select
                aria-label="Filter logs by wallet"
                value={historyWalletFilter}
                onChange={(e) => setHistoryWalletFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#102A43]"
              >
                <option value="all">All Wallets ({allExpenseLogs.length})</option>
                {state.wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({(w.sharedExpenses || []).length})
                  </option>
                ))}
              </select>

              <div className="text-xs text-slate-500">
                Total logged:{' '}
                <strong className="text-[#002970] tabular-nums">
                  {formatINR(
                    filteredExpenseLogs.reduce((sum, l) => sum + Number(l.amount || 0), 0),
                    hidden
                  )}
                </strong>
              </div>
            </div>

            <div className="mt-3 flex-1 overflow-y-auto space-y-2 pr-1">
              {filteredExpenseLogs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-400">
                  No logged expenses for this wallet yet.
                </div>
              ) : (
                filteredExpenseLogs.map((log) => (
                  <div
                    key={`${log.walletId}-${log.id}`}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-bold text-[#102A43] break-words">
                        {log.reason}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="rounded-md bg-[#F0F9FF] border border-[#BAE6FD] px-1.5 py-0.5 font-semibold text-[#002970]">
                          {log.walletName}
                        </span>
                        <span>
                          Used by <strong className="text-slate-700">{log.paidBy}</strong>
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
                    <span className="shrink-0 text-sm font-extrabold text-[#002970] tabular-nums">
                      {formatINR(log.amount, hidden)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(walletToDelete)}
        title="Delete Wallet?"
        message={
          walletToDelete
            ? `Delete "${walletToDelete.name}" (${formatINR(walletToDelete.balance)})? This action removes the demo wallet and its linked splits.`
            : ''
        }
        confirmLabel="Delete Wallet"
        onCancel={() => setWalletToDelete(null)}
        onConfirm={() => {
          if (walletToDelete) deleteWallet(walletToDelete.id);
          setWalletToDelete(null);
        }}
      />
    </div>
  );
}
