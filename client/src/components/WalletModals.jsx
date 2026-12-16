import React, { useState } from 'react';
import { X, Wallet, Layers, Zap, PlusCircle, ShieldAlert } from 'lucide-react';
import { CATEGORIES, SPLIT_CATEGORIES } from '../data/initialDemoData';
import { useWallet } from '../context/WalletContext';
import { formatINR } from '../utils/formatters';

export function AddWalletModal({ open, onClose }) {
  const { addWallet } = useWallet();
  const [name, setName] = useState('');
  const [type, setType] = useState('Personal');
  const [balance, setBalance] = useState('5000');
  const [description, setDescription] = useState('');

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    addWallet({ name, type, balance: Number(balance) || 0, description });
    setName('');
    setBalance('5000');
    setDescription('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0F9FF] text-[#00B9F1]">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#102A43]">Create New Wallet</h3>
              <p className="text-xs text-slate-500">Simulated demo wallet</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Wallet Name</label>
            <input
              type="text"
              required
              placeholder="e.g., Weekend Getaway, Side Hustle"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#00B9F1] focus:outline-none focus:ring-2 focus:ring-[#00B9F1]/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Wallet Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white focus:border-[#00B9F1] focus:outline-none"
              >
                <option value="Personal">Personal</option>
                <option value="Family">Family</option>
                <option value="Collaborative">Collaborative</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Initial Demo Balance (₹)</label>
              <input
                type="number"
                min="0"
                required
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:border-[#00B9F1] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
            <textarea
              rows="2"
              placeholder="Purpose of this wallet..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00B9F1] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#002970] px-4 py-2 text-sm font-semibold text-white hover:bg-[#001f57] transition"
            >
              Create Wallet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CreateSplitModal({ open, onClose }) {
  const { state, createSplit, personalWallet } = useWallet();
  const [name, setName] = useState('');
  const [mode, setMode] = useState('amount'); // 'amount' | 'percent'
  const [value, setValue] = useState('1500');
  const [walletId, setWalletId] = useState(personalWallet?.id || '');
  const [category, setCategory] = useState('Shopping');
  const [description, setDescription] = useState('');

  if (!open) return null;

  const selectedWallet = state.wallets.find((w) => w.id === (walletId || personalWallet?.id)) || personalWallet;
  const walletAllocated = state.splits
    .filter((s) => s.walletId === selectedWallet?.id)
    .reduce((sum, s) => sum + Number(s.amount || 0), 0);
  const availableUnsplit = Math.max(0, (selectedWallet?.balance || 0) - walletAllocated);
  const computedAmount =
    mode === 'percent'
      ? Math.round(((Number(value) || 0) / 100) * (selectedWallet?.balance || 0))
      : Number(value) || 0;
  const exceedsUnsplit = computedAmount > availableUnsplit;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || computedAmount <= 0) return;
    createSplit({
      name,
      amount: computedAmount,
      walletId: selectedWallet?.id,
      category,
      description,
    });
    setName('');
    setValue('1500');
    setDescription('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0F9FF] text-[#00B9F1]">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#102A43]">Create Money Split</h3>
              <p className="text-xs text-slate-500">Divide wallet funds into purposeful buckets</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Split Name</label>
            <input
              type="text"
              required
              placeholder="e.g., Education, Weekend Travel, Gadgets"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00B9F1] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Source Wallet</label>
              <select
                value={walletId || personalWallet?.id}
                onChange={(e) => setWalletId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-[#00B9F1] focus:outline-none"
              >
                {state.wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({formatINR(w.balance)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-[#00B9F1] focus:outline-none"
              >
                {SPLIT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-600">Allocation Input</label>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => { setMode('amount'); setValue('1500'); }}
                  className={`px-2.5 py-0.5 rounded-md font-semibold ${mode === 'amount' ? 'bg-white text-[#002970] shadow-sm' : 'text-slate-500'}`}
                >
                  Amount (₹)
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('percent'); setValue('10'); }}
                  className={`px-2.5 py-0.5 rounded-md font-semibold ${mode === 'percent' ? 'bg-white text-[#002970] shadow-sm' : 'text-slate-500'}`}
                >
                  Percentage (%)
                </button>
              </div>
            </div>
            <input
              type="number"
              min="1"
              max={mode === 'percent' ? 100 : undefined}
              required
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm tabular-nums focus:border-[#00B9F1] focus:outline-none"
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-500">
                Calculated split: <span className="font-semibold text-[#002970]">{formatINR(computedAmount)}</span>
              </span>
              <span className="text-slate-500">
                Available unsplit:{' '}
                <span className="font-semibold text-emerald-700 tabular-nums">
                  {formatINR(availableUnsplit)}
                </span>
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[10, 25, 50].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => {
                    setMode('percent');
                    setValue(String(pct));
                  }}
                  className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-[#F0F9FF] hover:text-[#002970] transition"
                >
                  {pct}%
                </button>
              ))}
              {availableUnsplit > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('amount');
                    setValue(String(availableUnsplit));
                  }}
                  className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 transition"
                >
                  Use Remaining ({formatINR(availableUnsplit)})
                </button>
              )}
            </div>
            {exceedsUnsplit && (
              <p className="mt-1.5 text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
                Exceeds unsplit balance by {formatINR(computedAmount - availableUnsplit)}.
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Purpose / Note</label>
            <input
              type="text"
              placeholder="Optional description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00B9F1] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#00B9F1] px-4 py-2 text-sm font-semibold text-white hover:bg-[#00a2d4] transition"
            >
              Save Split
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ReloadWalletModal({ open, onClose, suggestedAmount = 3000 }) {
  const { state, personalWallet, reloadWallet } = useWallet();
  const [walletId, setWalletId] = useState(personalWallet?.id || '');
  const [amount, setAmount] = useState(String(suggestedAmount));

  if (!open) return null;

  const presets = [1000, 2000, suggestedAmount, 5000].filter(
    (v, i, arr) => v > 0 && arr.indexOf(v) === i
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    reloadWallet(walletId || personalWallet?.id, Number(amount));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0F9FF] text-[#00B9F1]">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#102A43]">Smart Reload (Simulated)</h3>
              <p className="text-xs text-slate-500">Top up wallet without real payment gateway</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] p-3 text-xs text-[#002970]">
            Simulated Demo Mode: Adding funds here updates your demo ledger locally for presentation purposes. No real UPI/bank transfer occurs.
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Target Wallet</label>
            <select
              value={walletId || personalWallet?.id}
              onChange={(e) => setWalletId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white focus:border-[#00B9F1] focus:outline-none"
            >
              {state.wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({formatINR(w.balance)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Quick Amounts</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {presets.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setAmount(String(p))}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition ${
                    Number(amount) === p
                      ? 'bg-[#002970] text-white border-[#002970]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#00B9F1]'
                  }`}
                >
                  +{formatINR(p)}
                </button>
              ))}
            </div>
            <input
              type="number"
              min="100"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:border-[#00B9F1] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#002970] px-4 py-2 text-sm font-semibold text-white hover:bg-[#001f57] transition"
            >
              Confirm Simulated Reload
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function RecordTransactionModal({ open, onClose }) {
  const { state, personalWallet, emergencyReserve, recordTransaction } = useWallet();
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('expense');
  const [category, setCategory] = useState('Food');
  const [walletId, setWalletId] = useState(personalWallet?.id || '');
  const [reserveConfirmStep, setReserveConfirmStep] = useState(false);

  if (!open) return null;

  const selectedWallet = state.wallets.find((w) => w.id === (walletId || personalWallet?.id)) || personalWallet;
  const numAmount = Number(amount) || 0;
  const touchesReserve =
    type === 'expense' &&
    selectedWallet?.id === personalWallet?.id &&
    numAmount > Math.max(0, (selectedWallet?.balance || 0) - emergencyReserve);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || numAmount <= 0) return;
    if (touchesReserve && !reserveConfirmStep) {
      setReserveConfirmStep(true);
      return;
    }
    recordTransaction({
      title,
      amount: numAmount,
      type,
      category,
      walletId: selectedWallet?.id,
    });
    setTitle('');
    setAmount('');
    setReserveConfirmStep(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0F9FF] text-[#00B9F1]">
              <PlusCircle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#102A43]">Record Simulated Transaction</h3>
              <p className="text-xs text-slate-500">Updates wallet, charts &amp; Spendability live</p>
            </div>
          </div>
          <button
            onClick={() => { setReserveConfirmStep(false); onClose(); }}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {reserveConfirmStep ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-2">
              <div className="flex items-center gap-2 text-amber-800 font-bold text-sm">
                <ShieldAlert className="h-5 w-5" />
                Emergency Reserve Protection Triggered
              </div>
              <p className="text-xs text-amber-800 leading-relaxed">
                Spending <strong>{formatINR(numAmount)}</strong> exceeds your non-reserve Personal Wallet balance (
                {formatINR(Math.max(0, (selectedWallet?.balance || 0) - emergencyReserve))}) and will dip into your{' '}
                <strong>{formatINR(emergencyReserve)} Emergency Reserve</strong>. Confirm to proceed.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setType('expense')}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition ${type === 'expense' ? 'bg-white text-red-600 shadow-sm' : 'text-slate-600'}`}
                >
                  Expense (Debit)
                </button>
                <button
                  type="button"
                  onClick={() => setType('income')}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition ${type === 'income' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-600'}`}
                >
                  Income (Credit)
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Title / Merchant</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Zomato Dinner, Salary Credit"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00B9F1] focus:outline-none"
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
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm tabular-nums focus:border-[#00B9F1] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-[#00B9F1] focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Wallet</label>
                <select
                  value={walletId || personalWallet?.id}
                  onChange={(e) => setWalletId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-[#00B9F1] focus:outline-none"
                >
                  {state.wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({formatINR(w.balance)})
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                if (reserveConfirmStep) setReserveConfirmStep(false);
                else onClose();
              }}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              {reserveConfirmStep ? 'Back' : 'Cancel'}
            </button>
            <button
              type="submit"
              className={`rounded-xl px-4 py-2 text-sm font-semibold text-white transition ${
                reserveConfirmStep
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-[#002970] hover:bg-[#001f57]'
              }`}
            >
              {reserveConfirmStep ? 'Confirm Reserve Use' : 'Save Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
