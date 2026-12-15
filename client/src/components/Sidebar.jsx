import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Wallet,
  Layers,
  ArrowLeftRight,
  Receipt,
  Target,
  BarChart3,
  Users,
  Settings,
  Eye,
  EyeOff,
  X,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { formatINR } from '../utils/formatters';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/wallets', label: 'My Wallets', icon: Wallet },
  { to: '/splits', label: 'Money Split', icon: Layers },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/bills', label: 'Bills & Subscriptions', icon: Receipt },
  { to: '/goals', label: 'Goals & Savings', icon: Target },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/collaborators', label: 'Collaborators', icon: Users },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ mobileOpen, onCloseMobile }) {
  const {
    state,
    personalWallet,
    totalAllocatedSplits,
    upcomingCommitmentsTotal,
    spendability,
    toggleHideBalance,
  } = useWallet();

  const navigate = useNavigate();
  const hidden = state.user.hideBalance;

  const personalBalance = personalWallet?.balance || 0;
  const availableUnallocated = Math.max(0, personalBalance - totalAllocatedSplits);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200/80 w-72 select-none">
      {/* A. Brand Logo */}
      <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-slate-100">
        <div
          onClick={() => { navigate('/'); onCloseMobile(); }}
          className="flex items-center gap-3 cursor-pointer"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#00B9F1] to-[#002970] text-white font-extrabold text-sm shadow-sm">
            MA
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-[#002970]">MoneyAI</span>
            <p className="text-[11px] font-medium text-slate-500 -mt-0.5">SmartWallet AI</p>
          </div>
        </div>
        <button
          onClick={onCloseMobile}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Scrollable sidebar body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {/* B. Main Wallet Section */}
        <div className="rounded-2xl bg-gradient-to-br from-[#002970] to-[#00409c] p-4 text-white shadow-card">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-200">
              <Wallet className="h-4 w-4 text-[#00B9F1]" />
              <span>Main Wallet</span>
            </div>
            <button
              onClick={toggleHideBalance}
              className="rounded-lg bg-white/10 p-1.5 text-sky-100 hover:bg-white/20 transition"
              title={hidden ? 'Show balances' : 'Hide balances'}
              aria-label={hidden ? 'Show balances' : 'Hide balances'}
            >
              {hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>

          <div className="mt-2.5">
            <p className="text-[11px] text-sky-200/90">Total Wallet Balance</p>
            <p className="text-2xl font-extrabold tracking-tight tabular-nums">
              {formatINR(personalBalance, hidden)}
            </p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 pt-3 border-t border-white/15 text-[11px]">
            <div>
              <p className="text-sky-200/80">Allocated</p>
              <p className="font-bold tabular-nums">{formatINR(totalAllocatedSplits, hidden)}</p>
            </div>
            <div>
              <p className="text-sky-200/80">Bills Reserved</p>
              <p className="font-bold tabular-nums">{formatINR(upcomingCommitmentsTotal, hidden)}</p>
            </div>
            <div className="col-span-2 flex items-center justify-between rounded-xl bg-white/10 px-2.5 py-1.5 mt-0.5">
              <span className="text-sky-100">Available Unsplit</span>
              <span className="font-bold text-[#7dd3fc] tabular-nums">
                {formatINR(availableUnallocated, hidden)}
              </span>
            </div>
          </div>
        </div>

        {/* E. Sidebar Navigation */}
        <nav className="space-y-1">
          <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Navigation
          </p>
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#F0F9FF] text-[#002970] font-semibold border border-[#BAE6FD]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#002970]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? 'text-[#00B9F1]' : 'text-slate-400'
                    }`}
                  />
                  <span>{label}</span>
                  {label === 'Dashboard' && (
                    <span className="ml-auto rounded-full bg-[#F0F9FF] px-2 py-0.5 text-[10px] font-bold text-[#00B9F1] tabular-nums">
                      {formatINR(spendability.safeToSpend, hidden)}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block lg:fixed lg:inset-y-0 lg:left-0 lg:z-30">
        {sidebarContent}
      </aside>

      {/* Mobile/Tablet drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-50 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
