import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Menu, PlusCircle, ShieldCheck, Calendar, X, QrCode } from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { getGreeting } from '../utils/formatters';

export default function TopBar({ onOpenMobileSidebar, onOpenRecordTx }) {
  const {
    state,
    notifications,
    unreadNotificationCount,
    markNotificationsSeen,
    dismissNotification,
    clearNotifications,
  } = useWallet();
  const [notifOpen, setNotifOpen] = useState(false);
  const notifContainerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!notifOpen) return undefined;

    const handleOutsidePointerDown = (event) => {
      if (notifContainerRef.current && !notifContainerRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') setNotifOpen(false);
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [notifOpen]);

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 py-3.5">
      <div className="flex items-center justify-between gap-3 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenMobileSidebar}
            className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold text-[#102A43]">
                {getGreeting()}, {state.user.name}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F0F9FF] border border-[#BAE6FD] px-2.5 py-0.5 text-[11px] font-semibold text-[#002970]">
                <ShieldCheck className="h-3 w-3 text-[#00B9F1]" />
                Simulated Hackathon Demo
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500">
              Here&apos;s your financial overview today.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="hidden md:flex items-center gap-1.5 rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-1.5 text-xs font-medium text-slate-600">
            <Calendar className="h-3.5 w-3.5 text-[#00B9F1]" />
            <span>{todayFormatted}</span>
          </div>

          <button
            onClick={() => navigate('/scan-pay')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00B9F1] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#00a2d4] transition shadow-sm"
          >
            <QrCode className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Scan &amp; Pay</span>
          </button>

          <button
            onClick={onOpenRecordTx}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#002970] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#001f57] transition shadow-sm"
          >
            <PlusCircle className="h-3.5 w-3.5 text-[#00B9F1]" />
            Record Spend / Income
          </button>

          {/* Notification Popover */}
          <div ref={notifContainerRef} className="relative">
            <button
              onClick={() => {
                const nextOpen = !notifOpen;
                setNotifOpen(nextOpen);
                if (nextOpen && unreadNotificationCount > 0) {
                  markNotificationsSeen();
                }
              }}
              className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 transition"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#00B9F1] text-[10px] font-bold text-white">
                  {unreadNotificationCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white shadow-xl border border-slate-100 p-3 z-30">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                    <span className="text-xs font-bold text-[#002970]">
                      SmartWallet Alerts ({notifications.length})
                    </span>
                    <div className="flex items-center gap-2.5">
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={clearNotifications}
                          className="text-[11px] font-semibold text-slate-500 hover:text-red-600 transition"
                        >
                          Clear all
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-[11px] font-semibold text-[#00B9F1]"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 max-h-64 overflow-y-auto space-y-2">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-400">
                        You&apos;re all caught up!
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.key || n.id}
                          className={`rounded-xl p-2.5 text-xs border flex items-start justify-between gap-2 ${
                            n.tone === 'danger'
                              ? 'bg-red-50/70 border-red-100 text-red-900'
                              : n.tone === 'warning'
                              ? 'bg-amber-50/70 border-amber-100 text-amber-900'
                              : 'bg-[#F0F9FF] border-[#BAE6FD] text-[#002970]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="font-semibold">{n.title}</p>
                            <p className="mt-0.5 opacity-85">{n.description}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => dismissNotification(n.key)}
                            className="shrink-0 rounded-md p-0.5 opacity-60 hover:opacity-100 hover:bg-black/5 transition"
                            aria-label={`Dismiss ${n.title}`}
                            title="Dismiss"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
            )}
          </div>

          {/* Profile Avatar */}
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white pl-1.5 pr-2.5 py-1">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#00B9F1] to-[#002970] text-xs font-bold text-white">
              {state.user.avatarInitials}
            </div>
            <span className="hidden sm:inline text-xs font-semibold text-[#102A43]">
              {state.user.name}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
