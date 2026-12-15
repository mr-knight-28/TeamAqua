import React, { useState } from 'react';
import {
  Receipt,
  CalendarDays,
  CheckCircle2,
  Plus,
  Pencil,
  Trash2,
  Repeat,
  BellRing,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { CATEGORIES } from '../data/initialDemoData';
import { addDaysISO, daysUntil, formatDate, formatINR } from '../utils/formatters';
import ConfirmModal from '../components/ConfirmModal';

export default function BillsPage() {
  const {
    state,
    unpaidBills,
    upcomingCommitmentsTotal,
    detectedRecurring,
    addBill,
    editBill,
    deleteBill,
    markBillPaid,
  } = useWallet();

  const hidden = state.user.hideBalance;
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(addDaysISO(4));
  const [category, setCategory] = useState('Bills');
  const [isRecurring, setIsRecurring] = useState(true);
  const [billToDelete, setBillToDelete] = useState(null);

  const recurringMonthlyTotal = state.bills
    .filter((b) => b.isRecurring)
    .reduce((s, b) => s + Number(b.amount || 0), 0);

  const sortedBills = [...state.bills].sort(
    (a, b) => new Date(a.dueDate) - new Date(b.dueDate)
  );

  const startEdit = (bill) => {
    setEditingId(bill.id);
    setTitle(bill.title);
    setAmount(String(bill.amount));
    setDueDate(bill.dueDate);
    setCategory(bill.category);
    setIsRecurring(Boolean(bill.isRecurring));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !amount) return;
    if (editingId) {
      editBill(editingId, { title, amount: Number(amount), dueDate, category, isRecurring });
      setEditingId(null);
    } else {
      addBill({ title, amount: Number(amount), dueDate, category, isRecurring, cadence: 'Monthly' });
    }
    setTitle('');
    setAmount('');
    setDueDate(addDaysISO(5));
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#00B9F1]">
          Bills &amp; Subscriptions Manager
        </p>
        <h1 className="text-xl font-bold text-[#102A43]">
          Upcoming Commitments &amp; Recurring Detection
        </h1>
        <p className="text-xs text-slate-500">
          Every unpaid commitment automatically reserves funds in Smart Allocation and updates your Smart Spendability Score.
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#002970] text-white p-5 shadow-card">
          <p className="text-xs text-sky-200">Total Upcoming Commitments</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums">
            {formatINR(upcomingCommitmentsTotal, hidden)}
          </p>
          <p className="mt-1 text-[11px] text-sky-200/80">
            {unpaidBills.length} unpaid bill(s) deducted from Safe-to-Spend
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-card">
          <p className="text-xs text-slate-500">Monthly Recurring Summary</p>
          <p className="mt-1 text-2xl font-extrabold text-[#102A43] tabular-nums">
            {formatINR(recurringMonthlyTotal, hidden)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Auto-tracked subscriptions &amp; utilities
          </p>
        </div>

        <div className="rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD] p-5 shadow-card">
          <p className="text-xs font-semibold text-[#002970] flex items-center gap-1.5">
            <BellRing className="h-3.5 w-3.5 text-[#00B9F1]" /> Due Within 5 Days
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#002970]">
            {unpaidBills.filter((b) => daysUntil(b.dueDate) <= 5).length} Reminder(s)
          </p>
          <p className="mt-1 text-[11px] text-slate-600">
            Reserve recommended before due date
          </p>
        </div>
      </div>

      {/* Visual Due-Date Timeline */}
      <section className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-5">
        <h2 className="text-sm font-bold text-[#102A43] flex items-center gap-2 mb-4">
          <CalendarDays className="h-4 w-4 text-[#00B9F1]" /> Upcoming Due-Date Timeline
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {sortedBills.map((bill) => {
            const d = daysUntil(bill.dueDate);
            const isPaid = bill.status === 'paid';
            return (
              <div
                key={bill.id}
                className={`rounded-xl border p-3.5 transition ${
                  isPaid
                    ? 'bg-emerald-50/50 border-emerald-200'
                    : d <= 3
                    ? 'bg-amber-50/60 border-amber-200'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span
                    className={
                      isPaid
                        ? 'text-emerald-700'
                        : d <= 3
                        ? 'text-amber-700'
                        : 'text-[#002970]'
                    }
                  >
                    {isPaid ? 'PAID' : d <= 0 ? 'DUE TODAY' : `IN ${d} DAYS`}
                  </span>
                  <span className="text-slate-400">{formatDate(bill.dueDate)}</span>
                </div>
                <p className="mt-1.5 text-sm font-bold text-[#102A43]">{bill.title}</p>
                <p className="text-lg font-extrabold text-[#002970] tabular-nums">
                  {formatINR(bill.amount, hidden)}
                </p>

                <div className="mt-3 flex items-center justify-between gap-1.5">
                  {!isPaid ? (
                    <button
                      onClick={() => markBillPaid(bill.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#002970] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#001f57]"
                    >
                      <CheckCircle2 className="h-3 w-3 text-[#00B9F1]" /> Mark Paid
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-emerald-700">
                      Settled
                    </span>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => startEdit(bill)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-[#002970]"
                      title="Edit bill"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setBillToDelete(bill)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-500"
                      title="Delete bill"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Add/Edit Bill + Detected Recurring Patterns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 space-y-3.5"
        >
          <h3 className="text-sm font-bold text-[#102A43] flex items-center gap-2">
            <Plus className="h-4 w-4 text-[#00B9F1]" />
            {editingId ? 'Edit Bill / Subscription' : 'Add New Bill or Subscription'}
          </h3>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Bill Name</label>
            <input
              type="text"
              required
              placeholder="e.g., Electricity Bill, Spotify"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#00B9F1] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Amount (₹)</label>
              <input
                type="number"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs tabular-nums focus:border-[#00B9F1] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Due Date</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#00B9F1] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 items-center">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="rounded accent-[#00B9F1]"
              />
              Recurring monthly
            </label>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              className="rounded-xl bg-[#002970] px-4 py-2 text-xs font-semibold text-white hover:bg-[#001f57]"
            >
              {editingId ? 'Save Changes' : 'Add Bill'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setTitle('');
                  setAmount('');
                }}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Mathematical Recurring Pattern Detector */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/80 shadow-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#102A43] flex items-center gap-2">
              <Repeat className="h-4 w-4 text-[#00B9F1]" /> Statistical Recurring Payment Detection
            </h3>
            <span className="rounded-full bg-[#F0F9FF] px-2.5 py-0.5 text-[10px] font-bold text-[#002970]">
              Interval &amp; Variance Rule Engine
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Detected deterministically from transaction dates, intervals, and amount stability (no ML model used).
          </p>

          <div className="space-y-2">
            {detectedRecurring.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">
                Add repeated transactions with similar intervals to auto-detect new recurring commitments.
              </p>
            ) : (
              detectedRecurring.map((item) => (
                <div
                  key={item.title}
                  className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#102A43]">{item.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {item.cadence} (~every {item.avgIntervalDays}d) • {item.confidence}% consistency
                    </p>
                  </div>
                  <span className="font-extrabold text-[#002970] tabular-nums">
                    {formatINR(item.estimatedAmount, hidden)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(billToDelete)}
        title="Delete Bill?"
        message={
          billToDelete
            ? `Remove "${billToDelete.title}" (${formatINR(billToDelete.amount)})? Your Smart Spendability Score will update immediately.`
            : ''
        }
        confirmLabel="Delete Bill"
        onCancel={() => setBillToDelete(null)}
        onConfirm={() => {
          if (billToDelete) deleteBill(billToDelete.id);
          setBillToDelete(null);
        }}
      />
    </div>
  );
}
