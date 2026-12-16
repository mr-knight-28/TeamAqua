import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wallet,
  Users,
  Home,
  Plus,
  Trash2,
  ArrowRight,
  Receipt,
  ArrowUpRight,
  ArrowDownLeft,
  UserPlus,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { formatINR, daysUntil } from '../utils/formatters';
import SpendabilityCard from '../components/SpendabilityCard';
import SmartAllocationSection from '../components/SmartAllocationSection';
import SmartReloadCard from '../components/SmartReloadCard';
import ConfirmModal from '../components/ConfirmModal';
import AddWalletMemberModal from '../components/AddWalletMemberModal';

export default function DashboardPage({
  onOpenAddWallet,
  onOpenReload,
  onAskAquaman,
}) {
  const {
    state,
    personalWallet,
    familyWallet,
    collaborativeWallets,
    totalAllocatedSplits,
    unpaidBills,
    deleteWallet,
  } = useWallet();

  const navigate = useNavigate();
  const hidden = state.user.hideBalance;
  const [walletToDelete, setWalletToDelete] = useState(null);
  const [memberModalWallet, setMemberModalWallet] = useState(null);

  const personalBalance = personalWallet?.balance || 0;
  const personalAvailable = Math.max(0, personalBalance - totalAllocatedSplits);
  const personalTxCount = state.transactions.filter(
    (t) => t.walletId === personalWallet?.id
  ).length;
  const recentTx = state.transactions.slice(0, 5);

  const familyTotalSpent = (familyWallet?.members || []).reduce(
    (s, m) => s + Number(m.spent || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Smart Spendability Score Hero */}
      <SpendabilityCard onAskAquaman={onAskAquaman} />

      {/* Smart Reload Prediction */}
      <SmartReloadCard onOpenReload={onOpenReload} />

      {/* Wallet Collection */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#00B9F1]">
              Wallet Collection
            </p>
            <h2 className="text-lg font-bold text-[#102A43]">
              Personal, Family &amp; Collaborated Wallets
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenAddWallet}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#002970] px-4 py-2 text-xs font-semibold text-white hover:bg-[#001f57] transition shadow-sm"
          >
            <Plus className="h-4 w-4 text-[#00B9F1]" />
            Add Wallet
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {/* 1. Personal Wallet Card */}
          {personalWallet && (
            <div className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 flex flex-col justify-between hover:border-[#00B9F1]/60 transition">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F9FF] text-[#00B9F1]">
                      <Wallet className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="rounded-md bg-[#F0F9FF] px-2 py-0.5 text-[10px] font-bold uppercase text-[#002970]">
                        Personal
                      </span>
                      <h3 className="text-sm font-bold text-[#102A43] mt-0.5">
                        {personalWallet.name}
                      </h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMemberModalWallet(personalWallet)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#BAE6FD] bg-[#F0F9FF] px-2 py-1 text-[11px] font-semibold text-[#002970] hover:bg-[#e0f2fe] transition"
                    title="Add member to Personal Wallet"
                  >
                    <UserPlus className="h-3 w-3 text-[#00B9F1]" /> Member
                  </button>
                </div>

                <p className="mt-4 text-2xl font-extrabold text-[#002970] tabular-nums">
                  {formatINR(personalBalance, hidden)}
                </p>

                <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs">
                  <div>
                    <p className="text-[10px] text-slate-500">Allocated</p>
                    <p className="font-bold text-[#102A43] tabular-nums">
                      {formatINR(totalAllocatedSplits, hidden)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500">Unsplit</p>
                    <p className="font-bold text-emerald-700 tabular-nums">
                      {formatINR(personalAvailable, hidden)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500">Txns</p>
                    <p className="font-bold text-[#102A43] tabular-nums">{personalTxCount}</p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/wallets')}
                className="mt-4 inline-flex items-center justify-center gap-1.5 w-full rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] py-2 text-xs font-semibold text-[#002970] hover:bg-[#e0f2fe] transition"
              >
                View Details <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* 2. Family Wallet Card */}
          {familyWallet && (
            <div className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 flex flex-col justify-between hover:border-[#00B9F1]/60 transition">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <Home className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                        Family
                      </span>
                      <h3 className="text-sm font-bold text-[#102A43] mt-0.5">
                        {familyWallet.name}
                      </h3>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setMemberModalWallet(familyWallet)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#BAE6FD] bg-[#F0F9FF] px-2 py-1 text-[11px] font-semibold text-[#002970] hover:bg-[#e0f2fe] transition"
                      title="Add member to Family Wallet"
                    >
                      <UserPlus className="h-3 w-3 text-[#00B9F1]" /> Member
                    </button>
                    <button
                      onClick={() => setWalletToDelete(familyWallet)}
                      className="rounded-lg p-1.5 text-slate-300 hover:bg-red-50 hover:text-red-500 transition"
                      title="Delete wallet"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="mt-4 text-2xl font-extrabold text-[#002970] tabular-nums">
                  {formatINR(familyWallet.balance, hidden)}
                </p>

                <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs">
                  <div>
                    <p className="text-[10px] text-slate-500">Members</p>
                    <p className="font-bold text-[#102A43]">
                      {(familyWallet.members || []).length}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500">Spent</p>
                    <p className="font-bold text-amber-700 tabular-nums">
                      {formatINR(familyTotalSpent, hidden)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500">Upcoming</p>
                    <p className="font-bold text-[#102A43]">
                      {(familyWallet.upcomingFamilyExpenses || []).length}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/wallets')}
                className="mt-4 inline-flex items-center justify-center gap-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-[#102A43] hover:border-[#00B9F1] transition"
              >
                Manage Family Allowances <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* 3. Collaborated Wallets */}
          {collaborativeWallets.map((cw) => {
            const sharedTotal = (cw.sharedExpenses || []).reduce(
              (s, e) => s + Number(e.amount || 0),
              0
            );
            return (
              <div
                key={cw.id}
                className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 flex flex-col justify-between hover:border-[#00B9F1]/60 transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                        <Users className="h-5 w-5" />
                      </div>
                      <div>
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700">
                          Collaborative
                        </span>
                        <h3 className="text-sm font-bold text-[#102A43] mt-0.5">
                          {cw.name}
                        </h3>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setMemberModalWallet(cw)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#BAE6FD] bg-[#F0F9FF] px-2 py-1 text-[11px] font-semibold text-[#002970] hover:bg-[#e0f2fe] transition"
                        title={`Add member to ${cw.name}`}
                      >
                        <UserPlus className="h-3 w-3 text-[#00B9F1]" /> Member
                      </button>
                      <button
                        onClick={() => setWalletToDelete(cw)}
                        className="rounded-lg p-1.5 text-slate-300 hover:bg-red-50 hover:text-red-500 transition"
                        title="Delete wallet"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-4 text-2xl font-extrabold text-[#002970] tabular-nums">
                    {formatINR(cw.balance, hidden)}
                  </p>

                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs">
                    <div>
                      <p className="text-[10px] text-slate-500">Members</p>
                      <p className="font-bold text-[#102A43]">
                        {(cw.collaborators || []).length}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500">Shared Spend</p>
                      <p className="font-bold text-[#102A43] tabular-nums">
                        {formatINR(sharedTotal, hidden)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500">Expenses</p>
                      <p className="font-bold text-[#102A43]">
                        {(cw.sharedExpenses || []).length}
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/collaborators')}
                  className="mt-4 inline-flex items-center justify-center gap-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-[#102A43] hover:border-[#00B9F1] transition"
                >
                  Open Shared Wallet <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* AI Smart Money Allocation */}
      <SmartAllocationSection />

      {/* Bottom Snapshot: Upcoming Bills & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Bills */}
        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-[#00B9F1]" />
              <h3 className="text-sm font-bold text-[#102A43]">Upcoming Bills &amp; Subscriptions</h3>
            </div>
            <button
              onClick={() => navigate('/bills')}
              className="text-xs font-semibold text-[#002970] hover:text-[#00B9F1]"
            >
              Manage all →
            </button>
          </div>

          <div className="mt-3 space-y-2.5">
            {unpaidBills.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No upcoming unpaid bills.
              </p>
            ) : (
              unpaidBills.slice(0, 4).map((bill) => {
                const days = daysUntil(bill.dueDate);
                return (
                  <div
                    key={bill.id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 border border-slate-100"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#102A43]">{bill.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {days <= 0 ? 'Due today' : `Due in ${days} day${days === 1 ? '' : 's'}`} • {bill.category}
                      </p>
                    </div>
                    <span className="text-sm font-extrabold text-[#002970] tabular-nums">
                      {formatINR(bill.amount, hidden)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Recent Activity */}
        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-[#102A43]">Recent Activity</h3>
            <button
              onClick={() => navigate('/transactions')}
              className="text-xs font-semibold text-[#002970] hover:text-[#00B9F1]"
            >
              Full history →
            </button>
          </div>

          <div className="mt-3 space-y-2.5">
            {recentTx.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 border border-slate-100"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${
                      tx.type === 'income'
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'bg-slate-200/70 text-[#002970]'
                    }`}
                  >
                    {tx.type === 'income' ? (
                      <ArrowDownLeft className="h-4 w-4" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#102A43] truncate">{tx.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {tx.category} • {tx.date}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-sm font-bold tabular-nums ${
                    tx.type === 'income' ? 'text-emerald-600' : 'text-[#102A43]'
                  }`}
                >
                  {tx.type === 'income' ? '+' : '−'}
                  {formatINR(tx.amount, hidden)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <AddWalletMemberModal
        open={Boolean(memberModalWallet)}
        wallet={memberModalWallet}
        onClose={() => setMemberModalWallet(null)}
      />

      <ConfirmModal
        open={Boolean(walletToDelete)}
        title="Delete Wallet?"
        message={
          walletToDelete
            ? `Are you sure you want to delete "${walletToDelete.name}" (${formatINR(walletToDelete.balance)})? Associated splits and bills on this wallet will also be removed.`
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
