import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createInitialDemoState } from '../data/initialDemoData';
import {
  buildDailyExpenseSeries,
  computeSpendability,
  detectRecurringPatterns,
  generateSmartAllocationPlan,
  predictFutureBalance,
  predictSmartReload,
} from '../utils/statisticalEngine';

const STORAGE_KEY = 'moneyai_smartwallet_state_v1';

const WalletContext = createContext(null);

function migrateLegacyDemoUser(parsed) {
  const isLegacyUser =
    parsed?.user?.name === 'Pratik' ||
    parsed?.user?.email === 'pratik.sharma@moneyai.in';
  if (!isLegacyUser) return parsed;

  return {
    ...parsed,
    user: {
      ...parsed.user,
      name: parsed.user.name === 'Pratik' ? 'Demo User' : parsed.user.name,
      email:
        parsed.user.email === 'pratik.sharma@moneyai.in'
          ? 'demo@moneyai.in'
          : parsed.user.email,
      avatarInitials:
        parsed.user.avatarInitials === 'PS' ? 'DU' : parsed.user.avatarInitials,
    },
    wallets: parsed.wallets.map((w) => ({
      ...w,
      members: Array.isArray(w.members)
        ? w.members.map((m) =>
            m.name === 'Pratik (You)' ? { ...m, name: 'Demo User (You)' } : m
          )
        : w.members,
      collaborators: Array.isArray(w.collaborators)
        ? w.collaborators.map((c) =>
            c.name === 'Pratik'
              ? {
                  ...c,
                  name: 'Demo User',
                  email: c.email === 'pratik@moneyai.in' ? 'demo@moneyai.in' : c.email,
                }
              : c
          )
        : w.collaborators,
      sharedExpenses: Array.isArray(w.sharedExpenses)
        ? w.sharedExpenses.map((se) =>
            se.paidBy === 'Pratik' ? { ...se, paidBy: 'Demo User' } : se
          )
        : w.sharedExpenses,
    })),
    collaboratorActivity: Array.isArray(parsed.collaboratorActivity)
      ? parsed.collaboratorActivity.map((a) =>
          a.actor === 'Pratik' ? { ...a, actor: 'Demo User' } : a
        )
      : parsed.collaboratorActivity,
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialDemoState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.wallets)) return createInitialDemoState();
    return migrateLegacyDemoUser(parsed);
  } catch {
    return createInitialDemoState();
  }
}

export function WalletProvider({ children }) {
  const [state, setState] = useState(loadState);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in demo mode
    }
  }, [state]);

  const notify = (message, tone = 'info') => {
    setToast({ id: Date.now(), message, tone });
    setTimeout(() => {
      setToast((curr) => (curr && Date.now() - curr.id >= 3100 ? null : curr));
    }, 3200);
  };

  // Derived selectors
  const personalWallet = useMemo(
    () => state.wallets.find((w) => w.type === 'Personal') || state.wallets[0],
    [state.wallets]
  );

  const familyWallet = useMemo(
    () => state.wallets.find((w) => w.type === 'Family') || null,
    [state.wallets]
  );

  const collaborativeWallets = useMemo(
    () => state.wallets.filter((w) => w.type === 'Collaborative'),
    [state.wallets]
  );

  const totalPortfolioBalance = useMemo(
    () => state.wallets.reduce((sum, w) => sum + Number(w.balance || 0), 0),
    [state.wallets]
  );

  const totalAllocatedSplits = useMemo(
    () => state.splits.reduce((sum, s) => sum + Number(s.amount || 0), 0),
    [state.splits]
  );

  const emergencyReserve = useMemo(
    () =>
      state.splits
        .filter((s) => s.isEmergency || s.category === 'Emergency Fund')
        .reduce((sum, s) => sum + Number(s.amount || 0), 0),
    [state.splits]
  );

  const unpaidBills = useMemo(
    () => state.bills.filter((b) => b.status !== 'paid'),
    [state.bills]
  );

  const upcomingCommitmentsTotal = useMemo(
    () => unpaidBills.reduce((sum, b) => sum + Number(b.amount || 0), 0),
    [unpaidBills]
  );

  const spendability = useMemo(
    () =>
      computeSpendability(
        personalWallet?.balance || 0,
        upcomingCommitmentsTotal,
        emergencyReserve
      ),
    [personalWallet?.balance, upcomingCommitmentsTotal, emergencyReserve]
  );

  const reloadPrediction = useMemo(
    () =>
      predictSmartReload({
        currentBalance: personalWallet?.balance || 0,
        emergencyReserve,
        transactions: state.transactions,
        upcomingBills: state.bills,
        threshold: state.settings.lowBalanceThreshold,
        alpha: state.settings.smoothingAlpha,
      }),
    [
      personalWallet?.balance,
      emergencyReserve,
      state.transactions,
      state.bills,
      state.settings.lowBalanceThreshold,
      state.settings.smoothingAlpha,
    ]
  );

  const futureBalanceForecast = useMemo(
    () =>
      predictFutureBalance({
        currentBalance: personalWallet?.balance || 0,
        expectedIncome: 12000,
        avgDailySpending: reloadPrediction.avgDailySpending,
        upcomingBills: state.bills,
        days: 14,
      }),
    [personalWallet?.balance, reloadPrediction.avgDailySpending, state.bills]
  );

  const dailyExpenseSeries = useMemo(
    () => buildDailyExpenseSeries(state.transactions, 21),
    [state.transactions]
  );

  const detectedRecurring = useMemo(
    () => detectRecurringPatterns(state.transactions),
    [state.transactions]
  );

  const smartAllocationBuckets = useMemo(() => {
    if (state.smartAllocation.customBuckets) {
      return state.smartAllocation.customBuckets;
    }
    return generateSmartAllocationPlan({
      incomingAmount: state.smartAllocation.incomingAmount,
      unpaidBillsTotal: upcomingCommitmentsTotal,
      avgDailySpending: reloadPrediction.avgDailySpending,
    });
  }, [
    state.smartAllocation.customBuckets,
    state.smartAllocation.incomingAmount,
    upcomingCommitmentsTotal,
    reloadPrediction.avgDailySpending,
  ]);

  const notifications = useMemo(() => {
    const items = [];
    unpaidBills.forEach((b) => {
      items.push({
        id: `notif-bill-${b.id}`,
        title: `${b.title} due soon`,
        description: `₹${b.amount.toLocaleString('en-IN')} due on ${b.dueDate}`,
        tone: 'warning',
      });
    });
    if (reloadPrediction.isLowSoon) {
      items.push({
        id: 'notif-reload',
        title: 'Smart Reload Alert',
        description: reloadPrediction.message,
        tone: 'danger',
      });
    }
    if (state.pendingInvites.length > 0) {
      items.push({
        id: 'notif-invites',
        title: `${state.pendingInvites.length} pending collaborator invite(s)`,
        description: 'Review shared wallet invitations in Collaborators.',
        tone: 'info',
      });
    }
    const dismissed = new Set(state.dismissedNotificationKeys || []);
    return items
      .map((item) => ({ ...item, key: `${item.id}:${item.title}` }))
      .filter((item) => !dismissed.has(item.key));
  }, [
    unpaidBills,
    reloadPrediction,
    state.pendingInvites.length,
    state.dismissedNotificationKeys,
  ]);

  const unreadNotificationCount = useMemo(() => {
    const seen = new Set(state.seenNotificationKeys || []);
    return notifications.filter((n) => !seen.has(n.key)).length;
  }, [notifications, state.seenNotificationKeys]);

  // Actions
  const markNotificationsSeen = () => {
    if (notifications.length === 0) return;
    setState((prev) => {
      const seen = new Set(prev.seenNotificationKeys || []);
      notifications.forEach((n) => seen.add(n.key));
      return {
        ...prev,
        seenNotificationKeys: Array.from(seen),
      };
    });
  };

  const dismissNotification = (key) => {
    setState((prev) => {
      const dismissed = new Set(prev.dismissedNotificationKeys || []);
      const seen = new Set(prev.seenNotificationKeys || []);
      dismissed.add(key);
      seen.add(key);
      return {
        ...prev,
        dismissedNotificationKeys: Array.from(dismissed),
        seenNotificationKeys: Array.from(seen),
      };
    });
  };

  const clearNotifications = () => {
    if (notifications.length === 0) return;
    setState((prev) => {
      const dismissed = new Set(prev.dismissedNotificationKeys || []);
      const seen = new Set(prev.seenNotificationKeys || []);
      notifications.forEach((n) => {
        dismissed.add(n.key);
        seen.add(n.key);
      });
      return {
        ...prev,
        dismissedNotificationKeys: Array.from(dismissed),
        seenNotificationKeys: Array.from(seen),
      };
    });
  };
  const toggleHideBalance = () => {
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, hideBalance: !prev.user.hideBalance },
    }));
  };

  const addWallet = ({ name, type, balance, description }) => {
    const id = `wallet-${Date.now()}`;
    const newWallet = {
      id,
      name: name.trim(),
      type,
      balance: Math.max(0, Number(balance) || 0),
      description: description?.trim() || `${type} wallet`,
      isPrimary: false,
      createdAt: new Date().toISOString().split('T')[0],
      ...(type === 'Family'
        ? {
            members: [
              { id: `fm-${Date.now()}`, name: `${state.user.name} (You)`, role: 'Owner', monthlyAllocation: Number(balance) || 0, spent: 0, limit: Number(balance) || 0, category: 'General' },
            ],
            upcomingFamilyExpenses: [],
          }
        : {}),
      ...(type === 'Collaborative'
        ? {
            collaborators: [
              { id: `col-${Date.now()}`, name: state.user.name, email: state.user.email, role: 'Owner', contributed: Number(balance) || 0, pending: 0 },
            ],
            sharedExpenses: [],
          }
        : {}),
    };
    setState((prev) => ({
      ...prev,
      wallets: [...prev.wallets, newWallet],
    }));
    notify(`Created "${newWallet.name}" wallet (₹${newWallet.balance.toLocaleString('en-IN')}).`, 'success');
  };

  const deleteWallet = (walletId) => {
    const target = state.wallets.find((w) => w.id === walletId);
    if (!target || target.isPrimary) return;
    setState((prev) => ({
      ...prev,
      wallets: prev.wallets.filter((w) => w.id !== walletId),
      splits: prev.splits.filter((s) => s.walletId !== walletId),
      bills: prev.bills.filter((b) => b.walletId !== walletId),
    }));
    notify(`Removed wallet "${target.name}".`, 'info');
  };

  const createSplit = ({ name, amount, walletId, category, description }) => {
    const numAmount = Math.max(0, Number(amount) || 0);
    if (!name.trim() || numAmount <= 0) return;
    const isEmergency = category === 'Emergency Fund';
    const newSplit = {
      id: `split-${Date.now()}`,
      name: name.trim(),
      amount: numAmount,
      walletId: walletId || personalWallet.id,
      category,
      description: description?.trim() || '',
      spent: 0,
      isEmergency,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setState((prev) => ({
      ...prev,
      splits: [...prev.splits, newSplit],
      ...(isEmergency
        ? {
            emergencyHistory: [
              {
                id: `eh-${Date.now()}`,
                title: `Split Allocated: ${newSplit.name}`,
                amount: numAmount,
                type: 'credit',
                date: new Date().toISOString().split('T')[0],
              },
              ...prev.emergencyHistory,
            ],
          }
        : {}),
    }));
    notify(`Money Split "${newSplit.name}" created for ₹${numAmount.toLocaleString('en-IN')}.`, 'success');
  };

  const updateSplit = ({ id, name, amount, walletId, category, description }) => {
    const target = state.splits.find((s) => s.id === id);
    if (!target) return;
    const cleanName = String(name ?? target.name).trim();
    const numAmount = Math.max(1, Number(amount) || 0);
    if (!cleanName) return;
    const nextCategory = category || target.category;
    const isEmergency = nextCategory === 'Emergency Fund';

    setState((prev) => ({
      ...prev,
      splits: prev.splits.map((s) =>
        s.id === id
          ? {
              ...s,
              name: cleanName,
              amount: numAmount,
              walletId: walletId || s.walletId,
              category: nextCategory,
              isEmergency,
              description: description !== undefined ? String(description).trim() : s.description,
            }
          : s
      ),
    }));
    notify(`Updated split "${cleanName}" (₹${numAmount.toLocaleString('en-IN')}).`, 'success');
  };

  const spendFromSplit = ({ splitId, amount, note }) => {
    const target = state.splits.find((s) => s.id === splitId);
    if (!target) return;
    const numAmount = Math.min(target.amount, Math.max(1, Number(amount) || 0));
    if (numAmount <= 0) return;

    const today = new Date().toISOString().split('T')[0];
    const nowIso = new Date().toISOString();
    const cleanNote = String(note || '').trim();
    const txTitle = cleanNote ? `${target.name}: ${cleanNote}` : `${target.name} Spend`;
    const txCategoryMap = {
      'Upcoming Bills': 'Bills',
      'Monthly Expenses': 'Others',
      'Emergency Fund': 'Others',
    };
    const txCategory = txCategoryMap[target.category] || target.category || 'Others';

    setState((prev) => ({
      ...prev,
      splits: prev.splits.map((s) =>
        s.id === splitId
          ? {
              ...s,
              amount: Math.max(0, s.amount - numAmount),
              spent: (s.spent || 0) + numAmount,
            }
          : s
      ),
      wallets: prev.wallets.map((w) =>
        w.id === target.walletId
          ? { ...w, balance: Math.max(0, w.balance - numAmount) }
          : w
      ),
      transactions: [
        {
          id: `tx-${Date.now()}`,
          title: txTitle,
          category: txCategory,
          date: today,
          createdAt: nowIso,
          walletId: target.walletId,
          amount: numAmount,
          type: 'expense',
          source: 'Split Spend',
          actor: prev.user?.name || 'Demo User',
          splitName: target.name,
        },
        ...prev.transactions,
      ],
      ...(target.isEmergency
        ? {
            emergencyHistory: [
              {
                id: `eh-${Date.now()}`,
                title: cleanNote || `Spent from ${target.name}`,
                amount: numAmount,
                type: 'debit',
                date: today,
              },
              ...prev.emergencyHistory,
            ],
          }
        : {}),
    }));
    notify(`Logged ₹${numAmount.toLocaleString('en-IN')} from "${target.name}".`, 'success');
  };

  const deleteSplit = (splitId) => {
    const target = state.splits.find((s) => s.id === splitId);
    if (!target) return;
    setState((prev) => ({
      ...prev,
      splits: prev.splits.filter((s) => s.id !== splitId),
    }));
    notify(`Deleted split "${target.name}". ₹${target.amount.toLocaleString('en-IN')} returned to available balance.`, 'info');
  };

  const addBill = ({ title, amount, dueDate, category, isRecurring, cadence, walletId }) => {
    const numAmount = Math.max(1, Number(amount) || 0);
    const newBill = {
      id: `bill-${Date.now()}`,
      title: title.trim(),
      amount: numAmount,
      dueDate,
      category,
      isRecurring: Boolean(isRecurring),
      cadence: cadence || 'Monthly',
      status: 'upcoming',
      walletId: walletId || personalWallet.id,
    };
    setState((prev) => ({
      ...prev,
      bills: [...prev.bills, newBill],
    }));
    notify(`Added "${newBill.title}" (₹${numAmount.toLocaleString('en-IN')}). Spendability Score updated.`, 'success');
  };

  const editBill = (billId, updates) => {
    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) => (b.id === billId ? { ...b, ...updates, amount: Number(updates.amount ?? b.amount) } : b)),
    }));
    notify('Bill updated. Commitments and Spendability recalculated.', 'success');
  };

  const deleteBill = (billId) => {
    const target = state.bills.find((b) => b.id === billId);
    setState((prev) => ({
      ...prev,
      bills: prev.bills.filter((b) => b.id !== billId),
    }));
    if (target) notify(`Removed bill "${target.title}".`, 'info');
  };

  const markBillPaid = (billId) => {
    const bill = state.bills.find((b) => b.id === billId);
    if (!bill || bill.status === 'paid') return;
    const today = new Date().toISOString().split('T')[0];

    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) => (b.id === billId ? { ...b, status: 'paid', paidAt: today } : b)),
      wallets: prev.wallets.map((w) =>
        w.id === (bill.walletId || personalWallet.id)
          ? { ...w, balance: Math.max(0, w.balance - bill.amount) }
          : w
      ),
      transactions: [
        {
          id: `tx-${Date.now()}`,
          title: bill.title,
          category: bill.category || 'Bills',
          date: today,
          createdAt: new Date().toISOString(),
          walletId: bill.walletId || personalWallet.id,
          amount: bill.amount,
          type: 'expense',
          source: 'Bill Payment',
          actor: prev.user?.name || 'Demo User',
        },
        ...prev.transactions,
      ],
    }));
    notify(`Marked "${bill.title}" (₹${bill.amount.toLocaleString('en-IN')}) as paid.`, 'success');
  };

  const recordTransaction = ({ title, category, amount, type, walletId, date }) => {
    const numAmount = Math.max(1, Number(amount) || 0);
    const targetWalletId = walletId || personalWallet.id;
    const txDate = date || new Date().toISOString().split('T')[0];

    setState((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) => {
        if (w.id !== targetWalletId) return w;
        const nextBalance = type === 'income' ? w.balance + numAmount : Math.max(0, w.balance - numAmount);
        return { ...w, balance: nextBalance };
      }),
      transactions: [
        {
          id: `tx-${Date.now()}`,
          title: title.trim(),
          category,
          date: txDate,
          createdAt: new Date().toISOString(),
          walletId: targetWalletId,
          amount: numAmount,
          type,
          source: type === 'income' ? 'Income' : 'Transaction',
          actor: prev.user?.name || 'Demo User',
        },
        ...prev.transactions,
      ],
    }));
    notify(
      `${type === 'income' ? 'Credited' : 'Recorded'} ₹${numAmount.toLocaleString('en-IN')} (${title}).`,
      'success'
    );
  };

  const reloadWallet = (walletId, amount) => {
    const numAmount = Math.max(100, Number(amount) || 0);
    const targetId = walletId || personalWallet.id;
    const today = new Date().toISOString().split('T')[0];
    setState((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) => (w.id === targetId ? { ...w, balance: w.balance + numAmount } : w)),
      transactions: [
        {
          id: `tx-${Date.now()}`,
          title: 'Smart Reload (Simulated Top-up)',
          category: 'Others',
          date: today,
          createdAt: new Date().toISOString(),
          walletId: targetId,
          amount: numAmount,
          type: 'income',
          source: 'Wallet Reload',
          actor: prev.user?.name || 'Demo User',
        },
        ...prev.transactions,
      ],
    }));
    notify(`Simulated reload of ₹${numAmount.toLocaleString('en-IN')} completed.`, 'success');
  };

  // Smart Allocation approvals
  const simulateIncomingAllocation = (incomingAmount) => {
    const amount = Math.max(1000, Number(incomingAmount) || 10000);
    setState((prev) => ({
      ...prev,
      smartAllocation: {
        incomingAmount: amount,
        status: 'pending',
        lastUpdatedAt: new Date().toISOString().split('T')[0],
        customBuckets: null,
      },
    }));
    notify(`AI generated a recommended allocation plan for ₹${amount.toLocaleString('en-IN')}.`, 'info');
  };

  const applyAllocationPlan = (buckets, mode = 'accepted') => {
    const totalIncoming = buckets.reduce((s, b) => s + Number(b.amount || 0), 0);
    const today = new Date().toISOString().split('T')[0];

    setState((prev) => {
      // Credit personal wallet with the simulated incoming funds and update or create splits
      const updatedWallets = prev.wallets.map((w) =>
        w.id === personalWallet.id ? { ...w, balance: w.balance + totalIncoming } : w
      );

      let updatedSplits = [...prev.splits];
      const reserveBucket = buckets.find((b) => b.id === 'emergency_reserve');
      if (reserveBucket && reserveBucket.amount > 0) {
        const idx = updatedSplits.findIndex((s) => s.isEmergency || s.category === 'Emergency Fund');
        if (idx >= 0) {
          updatedSplits[idx] = {
            ...updatedSplits[idx],
            amount: updatedSplits[idx].amount + reserveBucket.amount,
          };
        }
      }

      const billsBucket = buckets.find((b) => b.id === 'upcoming_bills');
      if (billsBucket && billsBucket.amount > 0) {
        const idx = updatedSplits.findIndex((s) => s.category === 'Upcoming Bills');
        if (idx >= 0) {
          updatedSplits[idx] = {
            ...updatedSplits[idx],
            amount: updatedSplits[idx].amount + billsBucket.amount,
          };
        } else {
          updatedSplits.push({
            id: `split-bills-${Date.now()}`,
            name: 'Upcoming Bills Reserve',
            amount: billsBucket.amount,
            walletId: personalWallet.id,
            category: 'Upcoming Bills',
            description: 'Reserved via AI Smart Allocation approval.',
            spent: 0,
            isEmergency: false,
            createdAt: today,
          });
        }
      }

      return {
        ...prev,
        wallets: updatedWallets,
        splits: updatedSplits,
        transactions: [
          {
            id: `tx-${Date.now()}`,
            title: 'Incoming Credit + Smart Allocation',
            category: 'Others',
            date: today,
            walletId: personalWallet.id,
            amount: totalIncoming,
            type: 'income',
          },
          ...prev.transactions,
        ],
        smartAllocation: {
          ...prev.smartAllocation,
          status: mode,
          customBuckets: buckets,
          lastUpdatedAt: today,
        },
      };
    });

    notify(
      `Smart Allocation ${mode === 'modified' ? 'customized & approved' : 'accepted'} for ₹${totalIncoming.toLocaleString('en-IN')}.`,
      'success'
    );
  };

  const rejectSmartAllocation = () => {
    setState((prev) => ({
      ...prev,
      smartAllocation: {
        ...prev.smartAllocation,
        status: 'rejected',
        lastUpdatedAt: new Date().toISOString().split('T')[0],
      },
    }));
    notify('Recommendation dismissed. No funds were moved.', 'info');
  };

  // Goals & Emergency Reserve
  const addGoal = ({ title, targetAmount, currentAmount, category, monthlyContribution }) => {
    const newGoal = {
      id: `goal-${Date.now()}`,
      title: title.trim(),
      targetAmount: Math.max(500, Number(targetAmount) || 10000),
      currentAmount: Math.max(0, Number(currentAmount) || 0),
      category: category || 'Others',
      monthlyContribution: Math.max(500, Number(monthlyContribution) || 2000),
      targetDate: new Date(Date.now() + 180 * 86400000).toISOString().split('T')[0],
    };
    setState((prev) => ({ ...prev, goals: [...prev.goals, newGoal] }));
    notify(`Created savings goal "${newGoal.title}".`, 'success');
  };

  const contributeToGoal = (goalId, amount) => {
    const numAmount = Math.max(100, Number(amount) || 0);
    const goal = state.goals.find((g) => g.id === goalId);
    if (!goal) return;
    const today = new Date().toISOString().split('T')[0];

    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId ? { ...g, currentAmount: g.currentAmount + numAmount } : g
      ),
      wallets: prev.wallets.map((w) =>
        w.id === personalWallet.id ? { ...w, balance: Math.max(0, w.balance - numAmount) } : w
      ),
      transactions: [
        {
          id: `tx-${Date.now()}`,
          title: `Goal Saving: ${goal.title}`,
          category: goal.category || 'Others',
          date: today,
          walletId: personalWallet.id,
          amount: numAmount,
          type: 'expense',
        },
        ...prev.transactions,
      ],
    }));
    notify(`Added ₹${numAmount.toLocaleString('en-IN')} toward "${goal.title}".`, 'success');
  };

  const deleteGoal = (goalId) => {
    setState((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== goalId) }));
    notify('Savings goal removed.', 'info');
  };

  const updateEmergencyTarget = (target) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, emergencyReserveTarget: Math.max(1000, Number(target) || 15000) },
    }));
    notify('Emergency Reserve target updated.', 'success');
  };

  const allocateToEmergencyReserve = (amount) => {
    const numAmount = Math.max(100, Number(amount) || 0);
    const today = new Date().toISOString().split('T')[0];
    setState((prev) => {
      const idx = prev.splits.findIndex((s) => s.isEmergency || s.category === 'Emergency Fund');
      let nextSplits = [...prev.splits];
      if (idx >= 0) {
        nextSplits[idx] = { ...nextSplits[idx], amount: nextSplits[idx].amount + numAmount };
      } else {
        nextSplits.push({
          id: `split-em-${Date.now()}`,
          name: 'Emergency Reserve',
          amount: numAmount,
          walletId: personalWallet.id,
          category: 'Emergency Fund',
          description: 'Protected safety reserve.',
          spent: 0,
          isEmergency: true,
          createdAt: today,
        });
      }
      return {
        ...prev,
        splits: nextSplits,
        emergencyHistory: [
          { id: `eh-${Date.now()}`, title: 'Manual Reserve Top-Up', amount: numAmount, type: 'credit', date: today },
          ...prev.emergencyHistory,
        ],
      };
    });
    notify(`Allocated ₹${numAmount.toLocaleString('en-IN')} to Emergency Reserve.`, 'success');
  };

  const withdrawEmergencyReserve = (amount, reason) => {
    const numAmount = Math.max(100, Number(amount) || 0);
    const today = new Date().toISOString().split('T')[0];
    setState((prev) => {
      const idx = prev.splits.findIndex((s) => s.isEmergency || s.category === 'Emergency Fund');
      let nextSplits = [...prev.splits];
      if (idx >= 0) {
        nextSplits[idx] = {
          ...nextSplits[idx],
          amount: Math.max(0, nextSplits[idx].amount - numAmount),
        };
      }
      return {
        ...prev,
        splits: nextSplits,
        emergencyHistory: [
          {
            id: `eh-${Date.now()}`,
            title: reason?.trim() || 'Confirmed Emergency Withdrawal',
            amount: numAmount,
            type: 'debit',
            date: today,
          },
          ...prev.emergencyHistory,
        ],
      };
    });
    notify(`Released ₹${numAmount.toLocaleString('en-IN')} from Emergency Reserve after confirmation.`, 'warning');
  };

  // Family wallet actions
  const addFamilyMember = ({ name, role, monthlyAllocation, limit, category }) => {
    if (!familyWallet) return;
    const member = {
      id: `fm-${Date.now()}`,
      name: name.trim(),
      role: role || 'Viewer',
      monthlyAllocation: Number(monthlyAllocation) || 0,
      spent: 0,
      limit: Number(limit) || Number(monthlyAllocation) || 0,
      category: category || 'General',
    };
    setState((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) =>
        w.id === familyWallet.id ? { ...w, members: [...(w.members || []), member] } : w
      ),
    }));
    notify(`Added ${member.name} to Family Wallet.`, 'success');
  };

  const allocateFamilyMember = (memberId, amount, limit) => {
    if (!familyWallet) return;
    setState((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) => {
        if (w.id !== familyWallet.id) return w;
        return {
          ...w,
          members: (w.members || []).map((m) =>
            m.id === memberId
              ? {
                  ...m,
                  monthlyAllocation: Number(amount),
                  limit: Number(limit ?? m.limit),
                }
              : m
          ),
        };
      }),
    }));
    notify('Updated family member allowance & spending limit.', 'success');
  };

  const recordFamilyExpense = ({ memberId, title, amount, category }) => {
    if (!familyWallet) return;
    const cleanReason = String(title || '').trim().slice(0, 100);
    if (!cleanReason) return;
    const numAmount = Math.max(1, Number(amount) || 0);
    const today = new Date().toISOString().split('T')[0];
    const nowIso = new Date().toISOString();
    const member = (familyWallet.members || []).find((m) => m.id === memberId);
    const spenderName = member?.name || state.user.name;
    setState((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) => {
        if (w.id !== familyWallet.id) return w;
        return {
          ...w,
          balance: Math.max(0, w.balance - numAmount),
          members: (w.members || []).map((m) =>
            m.id === memberId ? { ...m, spent: m.spent + numAmount } : m
          ),
          sharedExpenses: [
            {
              id: `se-${Date.now()}`,
              title: cleanReason,
              reason: cleanReason,
              amount: numAmount,
              paidBy: spenderName,
              category: category || 'Food',
              date: today,
              createdAt: nowIso,
            },
            ...(w.sharedExpenses || []),
          ],
        };
      }),
      transactions: [
        {
          id: `tx-${Date.now()}`,
          title: cleanReason,
          category: category || 'Food',
          date: today,
          createdAt: nowIso,
          walletId: familyWallet.id,
          amount: numAmount,
          type: 'expense',
          source: 'Family Expense',
          actor: spenderName,
        },
        ...prev.transactions,
      ],
    }));
    notify(`Recorded ₹${numAmount.toLocaleString('en-IN')} family expense.`, 'success');
  };

  // Unified add member across Personal, Family, and Collaborative wallets
  const addMemberToWallet = ({
    walletId,
    name,
    username = '',
    phone = '',
    email = '',
    role = 'Editor',
    monthlyAllocation = 2000,
    limit = 2500,
    category = 'General',
  }) => {
    const wallet = state.wallets.find((w) => w.id === walletId);
    if (!wallet || !name?.trim()) return { added: false, reason: 'Invalid wallet or name.' };

    const cleanName = name.trim();
    const cleanPhone = phone.replace(/\s+/g, '').toLowerCase();
    const cleanUsername = username.replace(/^@/, '').trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    const existingList =
      wallet.type === 'Family' ? wallet.members || [] : wallet.collaborators || [];
    const isDuplicate = existingList.some((m) => {
      const mPhone = (m.phone || '').replace(/\s+/g, '').toLowerCase();
      const mUser = (m.username || '').replace(/^@/, '').trim().toLowerCase();
      const mEmail = (m.email || '').trim().toLowerCase();
      return (
        (cleanPhone && mPhone && mPhone === cleanPhone) ||
        (cleanUsername && mUser && mUser === cleanUsername) ||
        (cleanEmail && mEmail && mEmail === cleanEmail) ||
        m.name.trim().toLowerCase() === cleanName.toLowerCase()
      );
    });

    if (isDuplicate) {
      notify(`${cleanName} is already a member of "${wallet.name}".`, 'warning');
      return { added: false, reason: 'Already a member.' };
    }

    const today = new Date().toISOString().split('T')[0];

    setState((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) => {
        if (w.id !== walletId) return w;
        if (w.type === 'Family') {
          return {
            ...w,
            members: [
              ...(w.members || []),
              {
                id: `fm-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                name: cleanName,
                username: username.trim(),
                phone: phone.trim(),
                email: email.trim(),
                role: role || 'Viewer',
                monthlyAllocation: Number(monthlyAllocation) || 0,
                spent: 0,
                limit: Number(limit) || Number(monthlyAllocation) || 0,
                category: category || 'General',
              },
            ],
          };
        }
        return {
          ...w,
          collaborators: [
            ...(w.collaborators || []),
            {
              id: `col-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              name: cleanName,
              username: username.trim(),
              phone: phone.trim(),
              email: email.trim() || `${cleanName.toLowerCase().replace(/\s+/g, '.')}@moneyai.in`,
              role: role || 'Editor',
              contributed: 0,
              pending: 0,
            },
          ],
        };
      }),
      collaboratorActivity: [
        {
          id: `ca-${Date.now()}`,
          walletName: wallet.name,
          actor: state.user.name,
          action: `Added ${cleanName} (${role}) to "${wallet.name}"`,
          date: today,
        },
        ...prev.collaboratorActivity,
      ],
    }));

    notify(`Added ${cleanName} to "${wallet.name}".`, 'success');
    return { added: true };
  };

  // Collaborator actions
  const inviteCollaborator = ({
    walletId,
    name,
    email,
    role,
    note = '',
    deliveryStatus = 'demo_queued',
  }) => {
    const wallet = state.wallets.find((w) => w.id === walletId);
    if (!wallet) return;
    const today = new Date().toISOString().split('T')[0];
    const cleanEmail = email.trim();
    const displayName = name?.trim() || cleanEmail.split('@')[0];
    const invite = {
      id: `inv-${Date.now()}`,
      walletId,
      walletName: wallet.name,
      name: displayName,
      email: cleanEmail,
      role: role || 'Editor',
      note: note.trim(),
      deliveryStatus,
      sentAt: today,
    };
    setState((prev) => ({
      ...prev,
      pendingInvites: [invite, ...prev.pendingInvites],
      collaboratorActivity: [
        {
          id: `ca-${Date.now()}`,
          walletName: wallet.name,
          actor: state.user.name,
          action: `Sent ${deliveryStatus === 'email_sent' ? 'email' : 'demo'} invite to ${invite.email} (${invite.role})`,
          date: today,
        },
        ...prev.collaboratorActivity,
      ],
    }));
    notify(
      deliveryStatus === 'email_sent'
        ? `Email invite sent to ${invite.email} for "${wallet.name}".`
        : `Invite queued for ${invite.email} (Demo mode — add EmailJS keys in Settings for real email).`,
      'success'
    );
  };

  const acceptInviteDemo = (inviteId) => {
    const invite = state.pendingInvites.find((i) => i.id === inviteId);
    if (!invite) return;
    const today = new Date().toISOString().split('T')[0];
    setState((prev) => ({
      ...prev,
      pendingInvites: prev.pendingInvites.filter((i) => i.id !== inviteId),
      wallets: prev.wallets.map((w) => {
        if (w.id !== invite.walletId) return w;
        if (w.type === 'Family') {
          return {
            ...w,
            members: [
              ...(w.members || []),
              {
                id: `fm-${Date.now()}`,
                name: invite.name,
                email: invite.email,
                role: invite.role,
                monthlyAllocation: 2000,
                spent: 0,
                limit: 2500,
                category: 'General',
              },
            ],
          };
        }
        return {
          ...w,
          collaborators: [
            ...(w.collaborators || []),
            {
              id: `col-${Date.now()}`,
              name: invite.name,
              email: invite.email,
              role: invite.role,
              contributed: 0,
              pending: w.type === 'Collaborative' ? 2000 : 0,
            },
          ],
        };
      }),
      collaboratorActivity: [
        {
          id: `ca-${Date.now()}`,
          walletName: invite.walletName,
          actor: invite.name,
          action: `Joined "${invite.walletName}" as ${invite.role}`,
          date: today,
        },
        ...prev.collaboratorActivity,
      ],
    }));
    notify(`${invite.name} joined "${invite.walletName}".`, 'success');
  };

  const cancelInvite = (inviteId) => {
    setState((prev) => ({
      ...prev,
      pendingInvites: prev.pendingInvites.filter((i) => i.id !== inviteId),
    }));
    notify('Pending invitation cancelled.', 'info');
  };

  const removeCollaborator = (walletId, collaboratorId) => {
    const wallet = state.wallets.find((w) => w.id === walletId);
    const col = wallet?.collaborators?.find((c) => c.id === collaboratorId);
    if (!wallet || !col || col.role === 'Owner') return;
    const today = new Date().toISOString().split('T')[0];
    setState((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) =>
        w.id === walletId
          ? { ...w, collaborators: (w.collaborators || []).filter((c) => c.id !== collaboratorId) }
          : w
      ),
      collaboratorActivity: [
        {
          id: `ca-${Date.now()}`,
          walletName: wallet.name,
          actor: state.user.name,
          action: `Removed ${col.name} from wallet`,
          date: today,
        },
        ...prev.collaboratorActivity,
      ],
    }));
    notify(`Removed ${col.name} from "${wallet.name}".`, 'info');
  };

  const updateCollaboratorRole = (walletId, collaboratorId, role) => {
    setState((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) =>
        w.id === walletId
          ? {
              ...w,
              collaborators: (w.collaborators || []).map((c) =>
                c.id === collaboratorId ? { ...c, role } : c
              ),
            }
          : w
      ),
    }));
    notify(`Updated collaborator role to ${role}.`, 'success');
  };

  const recordContribution = ({ walletId, collaboratorId, amount }) => {
    const numAmount = Math.max(50, Number(amount) || 0);
    const wallet = state.wallets.find((w) => w.id === walletId);
    const col = wallet?.collaborators?.find((c) => c.id === collaboratorId);
    if (!wallet || !col) return;
    const today = new Date().toISOString().split('T')[0];
    setState((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) =>
        w.id === walletId
          ? {
              ...w,
              balance: w.balance + numAmount,
              collaborators: (w.collaborators || []).map((c) =>
                c.id === collaboratorId
                  ? {
                      ...c,
                      contributed: c.contributed + numAmount,
                      pending: Math.max(0, (c.pending || 0) - numAmount),
                    }
                  : c
              ),
            }
          : w
      ),
      transactions: [
        {
          id: `tx-${Date.now()}`,
          title: `Contribution by ${col.name}`,
          category: 'Others',
          date: today,
          createdAt: new Date().toISOString(),
          walletId,
          amount: numAmount,
          type: 'income',
          source: 'Contribution',
          actor: col.name,
        },
        ...prev.transactions,
      ],
      collaboratorActivity: [
        {
          id: `ca-${Date.now()}`,
          walletName: wallet.name,
          actor: col.name,
          action: `Contributed ₹${numAmount.toLocaleString('en-IN')}`,
          date: today,
        },
        ...prev.collaboratorActivity,
      ],
    }));
    notify(`Recorded ₹${numAmount.toLocaleString('en-IN')} contribution from ${col.name}.`, 'success');
  };

  const recordSharedExpense = ({ walletId, title, reason, amount, paidBy, category }) => {
    const cleanReason = String(reason ?? title ?? '').trim().slice(0, 100);
    if (!cleanReason) return;
    const numAmount = Math.max(1, Number(amount) || 0);
    const wallet = state.wallets.find((w) => w.id === walletId);
    if (!wallet) return;
    const today = new Date().toISOString().split('T')[0];
    const nowIso = new Date().toISOString();
    const spender = String(paidBy || state.user.name).trim() || state.user.name;
    setState((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) =>
        w.id === walletId
          ? {
              ...w,
              balance: Math.max(0, w.balance - numAmount),
              sharedExpenses: [
                {
                  id: `se-${Date.now()}`,
                  title: cleanReason,
                  reason: cleanReason,
                  amount: numAmount,
                  paidBy: spender,
                  category: category || 'Others',
                  date: today,
                  createdAt: nowIso,
                },
                ...(w.sharedExpenses || []),
              ],
            }
          : w
      ),
      transactions: [
        {
          id: `tx-${Date.now()}`,
          title: cleanReason,
          category: category || 'Others',
          date: today,
          createdAt: nowIso,
          walletId,
          amount: numAmount,
          type: 'expense',
          source: 'Shared Expense',
          actor: spender,
        },
        ...prev.transactions,
      ],
      collaboratorActivity: [
        {
          id: `ca-${Date.now()}`,
          walletName: wallet.name,
          actor: spender,
          action: `Logged expense "${cleanReason}" (₹${numAmount.toLocaleString('en-IN')})`,
          date: today,
        },
        ...prev.collaboratorActivity,
      ],
    }));
    notify(`Logged expense "${cleanReason}" (₹${numAmount.toLocaleString('en-IN')}) in ${wallet.name}.`, 'success');
  };

  const payViaQr = ({
    walletId,
    merchantName,
    upiId = '',
    amount,
    note = '',
    category = 'Others',
    actorName = '',
    memberId = '',
  }) => {
    const numAmount = Math.max(0, Number(amount) || 0);
    const wallet = state.wallets.find((w) => w.id === walletId);
    if (!wallet) return { success: false, error: 'Selected wallet not found.' };
    if (numAmount <= 0) return { success: false, error: 'Enter a valid payment amount.' };
    if (numAmount > wallet.balance) {
      notify(`Insufficient balance in ${wallet.name}.`, 'warning');
      return { success: false, error: `Insufficient balance in ${wallet.name}.` };
    }

    const today = new Date().toISOString().split('T')[0];
    const nowIso = new Date().toISOString();
    const cleanMerchant = String(merchantName || 'QR Merchant').trim();
    const cleanNote = String(note || '').trim().slice(0, 100);
    const txTitle = cleanNote ? `${cleanMerchant} — ${cleanNote}` : `QR Pay: ${cleanMerchant}`;
    const txnId = `QR${Date.now().toString().slice(-8)}`;

    let resolvedActor = String(actorName || state.user.name).trim() || state.user.name;
    if (wallet.type === 'Family' && memberId) {
      const fam = (wallet.members || []).find((m) => m.id === memberId);
      if (fam) resolvedActor = fam.name;
    }

    const newBalance = Math.max(0, wallet.balance - numAmount);

    setState((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) => {
        if (w.id !== walletId) return w;

        const nextSharedExpense =
          w.type === 'Family' || w.type === 'Collaborative'
            ? [
                {
                  id: `se-${Date.now()}`,
                  title: txTitle,
                  reason: txTitle,
                  amount: numAmount,
                  paidBy: resolvedActor,
                  category,
                  date: today,
                  createdAt: nowIso,
                },
                ...(w.sharedExpenses || []),
              ]
            : w.sharedExpenses;

        const nextMembers =
          w.type === 'Family'
            ? (w.members || []).map((m, idx) => {
                const match = memberId ? m.id === memberId : idx === 0;
                return match ? { ...m, spent: (m.spent || 0) + numAmount } : m;
              })
            : w.members;

        return {
          ...w,
          balance: newBalance,
          ...(nextMembers ? { members: nextMembers } : {}),
          ...(nextSharedExpense ? { sharedExpenses: nextSharedExpense } : {}),
        };
      }),
      transactions: [
        {
          id: `tx-${Date.now()}`,
          title: txTitle,
          category,
          date: today,
          createdAt: nowIso,
          walletId,
          amount: numAmount,
          type: 'expense',
          source: 'QR Payment',
          actor: resolvedActor,
          upiId: upiId.trim(),
        },
        ...prev.transactions,
      ],
      ...(wallet.type === 'Collaborative'
        ? {
            collaboratorActivity: [
              {
                id: `ca-${Date.now()}`,
                walletName: wallet.name,
                actor: resolvedActor,
                action: `Paid ${cleanMerchant} (₹${numAmount.toLocaleString('en-IN')}) via QR`,
                date: today,
              },
              ...prev.collaboratorActivity,
            ],
          }
        : {}),
    }));

    notify(
      `Paid ₹${numAmount.toLocaleString('en-IN')} to ${cleanMerchant} from ${wallet.name}.`,
      'success'
    );
    return {
      success: true,
      txnId,
      walletName: wallet.name,
      newBalance,
      amount: numAmount,
      merchantName: cleanMerchant,
      upiId,
    };
  };

  const updateSettings = (updates) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...updates },
    }));
    notify('Preferences saved.', 'success');
  };

  const updateUserProfile = (updates) => {
    setState((prev) => {
      const nextUser = { ...prev.user, ...updates };
      if (updates.name && !updates.avatarInitials) {
        const words = updates.name.trim().split(/\s+/).filter(Boolean);
        nextUser.avatarInitials =
          words.length >= 2
            ? `${words[0][0]}${words[1][0]}`.toUpperCase()
            : updates.name.trim().slice(0, 2).toUpperCase() || 'DU';
      }
      return {
        ...prev,
        user: nextUser,
      };
    });
    notify('Profile updated.', 'success');
  };

  const resetDemoData = () => {
    const fresh = createInitialDemoState();
    setState(fresh);
    notify('Demo data restored to initial MoneyAI state.', 'info');
  };

  const allWalletLogs = useMemo(() => {
    const walletMap = new Map(state.wallets.map((w) => [w.id, w]));
    const logs = [];
    const seenKeys = new Set();

    state.transactions.forEach((tx, idx) => {
      const wallet = walletMap.get(tx.walletId);
      const dedupeKey = `${tx.walletId}|${tx.title}|${tx.amount}|${tx.date}`;
      seenKeys.add(dedupeKey);
      logs.push({
        id: tx.id,
        walletId: tx.walletId,
        walletName: wallet?.name || 'Wallet',
        walletType: wallet?.type || 'Personal',
        title: tx.title,
        category: tx.category || 'Others',
        amount: Number(tx.amount || 0),
        type: tx.type || 'expense',
        source: tx.source || (tx.type === 'income' ? 'Income' : 'Expense'),
        actor: tx.actor || state.user.name,
        splitName: tx.splitName || null,
        date: tx.date,
        createdAt: tx.createdAt || null,
        _order: idx,
      });
    });

    state.wallets.forEach((w) => {
      (w.sharedExpenses || []).forEach((se, idx) => {
        const title = se.reason || se.title;
        const dedupeKey = `${w.id}|${title}|${se.amount}|${se.date}`;
        if (seenKeys.has(dedupeKey)) return;
        seenKeys.add(dedupeKey);
        logs.push({
          id: `${w.id}-${se.id}`,
          walletId: w.id,
          walletName: w.name,
          walletType: w.type,
          title,
          category: se.category || 'Others',
          amount: Number(se.amount || 0),
          type: 'expense',
          source: w.type === 'Family' ? 'Family Expense' : 'Shared Expense',
          actor: se.paidBy || state.user.name,
          splitName: null,
          date: se.date,
          createdAt: se.createdAt || null,
          _order: 1000 + idx,
        });
      });
    });

    return logs.sort((a, b) => {
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : new Date(a.date || 0).getTime();
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : new Date(b.date || 0).getTime();
      if (bTime !== aTime) return bTime - aTime;
      return a._order - b._order;
    });
  }, [state.transactions, state.wallets, state.user.name]);

  const value = {
    state,
    toast,
    allWalletLogs,
    personalWallet,
    familyWallet,
    collaborativeWallets,
    totalPortfolioBalance,
    totalAllocatedSplits,
    emergencyReserve,
    unpaidBills,
    upcomingCommitmentsTotal,
    spendability,
    reloadPrediction,
    futureBalanceForecast,
    dailyExpenseSeries,
    detectedRecurring,
    smartAllocationBuckets,
    notifications,
    unreadNotificationCount,
    markNotificationsSeen,
    dismissNotification,
    clearNotifications,
    notify,
    toggleHideBalance,
    addWallet,
    deleteWallet,
    createSplit,
    updateSplit,
    spendFromSplit,
    deleteSplit,
    addBill,
    editBill,
    deleteBill,
    markBillPaid,
    recordTransaction,
    reloadWallet,
    simulateIncomingAllocation,
    applyAllocationPlan,
    rejectSmartAllocation,
    addGoal,
    contributeToGoal,
    deleteGoal,
    updateEmergencyTarget,
    allocateToEmergencyReserve,
    withdrawEmergencyReserve,
    addFamilyMember,
    allocateFamilyMember,
    recordFamilyExpense,
    addMemberToWallet,
    inviteCollaborator,
    acceptInviteDemo,
    cancelInvite,
    removeCollaborator,
    updateCollaboratorRole,
    recordContribution,
    recordSharedExpense,
    payViaQr,
    updateSettings,
    updateUserProfile,
    resetDemoData,
  };

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used inside WalletProvider');
  return ctx;
}
