/**
 * AQUAMAN — Context-Aware Financial Companion Service
 * Connects to Groq LLM via VITE_GROQ_API_KEY in client/.env, grounded strictly in
 * MoneyAI's deterministic mathematical & live wallet state.
 * Falls back cleanly to deterministic contextual replies when no key is set.
 */

const fmt = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;

export function isGroqConfigured() {
  return Boolean(import.meta.env.VITE_GROQ_API_KEY?.trim());
}

export const SUGGESTED_QUESTIONS = [
  'How much can I safely spend today?',
  'Why is my spendability score low?',
  'How much should I reserve for upcoming bills?',
  'Where am I spending the most?',
  'Can I afford to buy a laptop?',
  'Predict my expenses for next month.',
  'How much money should I allocate to savings?',
  'Show my family wallet spending.',
];

function extractRupeeAmount(text) {
  const match = text.replace(/,/g, '').match(/(?:rs\.?|inr|₹)?\s*(\d{2,7})/i);
  return match ? Number(match[1]) : null;
}

function buildAquamanSystemPrompt(ctx) {
  const {
    userName = 'User',
    wallets = [],
    splits = [],
    bills = [],
    goals = [],
    transactions = [],
    spendability,
    reloadPrediction,
    emergencyReserve,
    settings,
  } = ctx;

  const snapshot = {
    user: userName,
    currency: 'INR (₹)',
    spendability: {
      totalPersonalBalance: spendability.totalBalance,
      upcomingCommitments: spendability.upcomingCommitments,
      emergencyReserve: spendability.emergencyReserve,
      safeToSpendToday: spendability.safeToSpend,
      uncommittedRatioPct: spendability.ratio,
      healthStatus: spendability.health,
    },
    wallets: wallets.map((w) => ({
      name: w.name,
      type: w.type,
      balance: w.balance,
      members: w.members?.map((m) => ({
        name: m.name,
        role: m.role,
        allocated: m.monthlyAllocation,
        spent: m.spent,
        limit: m.limit,
      })),
      collaborators: w.collaborators?.map((c) => ({
        name: c.name,
        role: c.role,
        contributed: c.contributed,
        pending: c.pending,
      })),
      sharedExpenses: (w.sharedExpenses || []).slice(0, 5),
    })),
    moneySplits: splits.map((s) => ({
      name: s.name,
      category: s.category,
      amount: s.amount,
      spent: s.spent || 0,
      isEmergency: Boolean(s.isEmergency),
    })),
    upcomingBills: bills
      .filter((b) => b.status !== 'paid')
      .map((b) => ({ title: b.title, amount: b.amount, dueDate: b.dueDate, category: b.category })),
    goals: goals.map((g) => ({
      title: g.title,
      saved: g.currentAmount,
      target: g.targetAmount,
      monthlyContribution: g.monthlyContribution,
    })),
    statisticalForecast: {
      avgDailySpend: reloadPrediction.avgDailySpending,
      sma7: reloadPrediction.sma7,
      wma7: reloadPrediction.wma7,
      emaForecast: reloadPrediction.emaForecast,
      stdDev: reloadPrediction.stdDev,
      estimatedDaysUntilLowThreshold: reloadPrediction.estimatedDaysLeft,
      lowBalanceThreshold: settings.lowBalanceThreshold,
      suggestedReload: reloadPrediction.suggestedReloadAmount,
      emergencyReserveTotal: emergencyReserve,
      emergencyReserveTarget: settings.emergencyReserveTarget,
    },
    recentTransactions: transactions.slice(0, 12).map((t) => ({
      title: t.title,
      category: t.category,
      amount: t.amount,
      type: t.type,
      date: t.date,
    })),
  };

  return (
    `You are AQUAMAN, the AI financial companion inside MoneyAI (SmartWallet AI).\n` +
    `Rules:\n` +
    `1. Answer strictly using the verified INR numbers in the LIVE WALLET SNAPSHOT below. Never invent balances, bills, or forecasts.\n` +
    `2. Predictions in MoneyAI come from a deterministic statistical engine (SMA, WMA, Exponential Smoothing, Standard Deviation)—never claim trained ML models.\n` +
    `3. Give clear, concise, actionable explanations (use **bold** for key figures and short bullet points where helpful).\n` +
    `4. When asked "Can I afford/spend ₹X?", compare X directly against safeToSpendToday and state the exact remaining buffer.\n\n` +
    `LIVE WALLET SNAPSHOT:\n${JSON.stringify(snapshot)}`
  );
}

async function queryGroqLLM(userMessage, ctx, history = []) {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY?.trim();
  if (!apiKey) return null;

  const model = import.meta.env.VITE_GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile';
  const recentHistory = history
    .filter((m) => m.id !== 'welcome-1' && (m.sender === 'user' || m.sender === 'aquaman'))
    .slice(-6)
    .map((m) => ({
      role: m.sender === 'user' ? 'user' : 'assistant',
      content: m.text,
    }));

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: buildAquamanSystemPrompt(ctx) },
        ...recentHistory,
        { role: 'user', content: userMessage },
      ],
      temperature: 0.35,
      max_tokens: 450,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Groq API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content?.trim() || null;
}

export async function generateAquamanReply(userMessage, ctx, history = []) {
  if (isGroqConfigured()) {
    try {
      const llmReply = await queryGroqLLM(userMessage, ctx, history);
      if (llmReply) return llmReply;
    } catch {
      const fallback = generateLocalReply(userMessage, ctx);
      return `${fallback}\n\n*(Groq LLM request failed — showing deterministic local calculation.)*`;
    }
  }
  return generateLocalReply(userMessage, ctx);
}

function generateLocalReply(userMessage, ctx) {
  const q = userMessage.trim().toLowerCase();

  const {
    personalWallet,
    familyWallet,
    collaborativeWallets,
    wallets,
    splits,
    bills,
    goals,
    transactions,
    spendability,
    reloadPrediction,
    emergencyReserve,
    settings,
  } = ctx;

  const unpaidBills = bills.filter((b) => b.status !== 'paid');
  const totalUnpaidBills = unpaidBills.reduce((s, b) => s + Number(b.amount || 0), 0);
  const totalAllWallets = wallets.reduce((s, w) => s + Number(w.balance || 0), 0);

  // Category spend breakdown
  const catMap = {};
  transactions
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      catMap[t.category] = (catMap[t.category] || 0) + Number(t.amount || 0);
    });
  const sortedCats = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
  const topCat = sortedCats[0];

  // 1. Specific affordability check: "Can I spend ₹2,000 today?" / "Can I afford ₹X?"
  const requestedAmount = extractRupeeAmount(q);
  if (
    requestedAmount !== null &&
    (q.includes('spend') || q.includes('afford') || q.includes('buy') || q.includes('pay'))
  ) {
    const safe = spendability.safeToSpend;
    const afterSpend = safe - requestedAmount;
    if (requestedAmount <= safe) {
      return (
        `Your Personal Wallet balance is ${fmt(spendability.totalBalance)}. After accounting for ${fmt(spendability.upcomingCommitments)} in upcoming bills and your ${fmt(spendability.emergencyReserve)} Emergency Reserve, you have ${fmt(safe)} safe to spend.\n\n` +
        `A ${fmt(requestedAmount)} purchase is **safe today** and would still leave ${fmt(afterSpend)} of safe-to-spend buffer.`
      );
    }
    const shortfall = requestedAmount - safe;
    return (
      `I recommend holding off on spending ${fmt(requestedAmount)} right now. Your Personal Wallet has ${fmt(spendability.totalBalance)}, but ${fmt(spendability.upcomingCommitments)} is needed for upcoming bills and ${fmt(spendability.emergencyReserve)} is protected in Emergency Reserve — leaving ${fmt(safe)} safe to spend.\n\n` +
      `Spending ${fmt(requestedAmount)} would dip ${fmt(shortfall)} into your reserved commitments or emergency buffer.`
    );
  }

  // 2. Laptop / specific goal affordability
  if (q.includes('laptop') || q.includes('goal') || q.includes('vacation')) {
    const laptopGoal =
      goals.find((g) => g.title.toLowerCase().includes('laptop')) || goals[0];
    if (!laptopGoal) {
      return `You currently have ${fmt(spendability.safeToSpend)} safe to spend in your Personal Wallet, and no active laptop goal yet. Create one in Goals & Savings to track your progress!`;
    }
    const remaining = Math.max(0, laptopGoal.targetAmount - laptopGoal.currentAmount);
    const monthsEst = laptopGoal.monthlyContribution > 0
      ? Math.ceil(remaining / laptopGoal.monthlyContribution)
      : null;
    const canBuyOutright = spendability.safeToSpend >= remaining;

    if (canBuyOutright) {
      return `Your **${laptopGoal.title}** goal needs ${fmt(remaining)} more (${fmt(laptopGoal.currentAmount)} saved of ${fmt(laptopGoal.targetAmount)}). You have ${fmt(spendability.safeToSpend)} safe to spend right now, so you could cover it—though allocating gradually protects your daily cashflow.`;
    }
    return (
      `For **${laptopGoal.title}** (target ${fmt(laptopGoal.targetAmount)}), you've saved ${fmt(laptopGoal.currentAmount)} and still need ${fmt(remaining)}.\n\n` +
      `Since your current Safe-to-Spend balance is ${fmt(spendability.safeToSpend)}, buying it outright today isn't advisable. At ${fmt(laptopGoal.monthlyContribution || 4500)}/month, you'll reach your target in ~${monthsEst || 8} months.`
    );
  }

  // 3. How much can I safely spend today?
  if (q.includes('safely spend') || q.includes('safe to spend') || q.includes('spend today')) {
    return (
      `You can safely spend **${fmt(spendability.safeToSpend)}** today (**${spendability.health}** status).\n\n` +
      `Calculation:\n` +
      `• Personal Wallet Balance: ${fmt(spendability.totalBalance)}\n` +
      `• Minus Upcoming Commitments (${unpaidBills.length} bills): −${fmt(spendability.upcomingCommitments)}\n` +
      `• Minus Emergency Reserve: −${fmt(spendability.emergencyReserve)}\n` +
      `• Safe to Spend = **${fmt(spendability.safeToSpend)}**`
    );
  }

  // 4. Why is my spendability score low / status explanation?
  if (q.includes('spendability') || q.includes('score') || q.includes('low')) {
    const topBill = [...unpaidBills].sort((a, b) => b.amount - a.amount)[0];
    return (
      `Your Spendability Health is currently **${spendability.health}** (${spendability.ratio}% of your ${fmt(spendability.totalBalance)} Personal Wallet is uncommitted).\n\n` +
      `Why funds are held back:\n` +
      `• **${fmt(spendability.upcomingCommitments)}** is reserved for ${unpaidBills.length} upcoming bills${topBill ? ` (largest: ${topBill.title} at ${fmt(topBill.amount)})` : ''}.\n` +
      `• **${fmt(spendability.emergencyReserve)}** is locked in your Emergency Reserve.\n` +
      `• Your statistical daily burn rate is **${fmt(reloadPrediction.avgDailySpending)}/day**, giving ~${reloadPrediction.estimatedDaysLeft} days of runway above ${fmt(settings.lowBalanceThreshold)}.`
    );
  }

  // 5. Upcoming bills & reserve
  if (q.includes('bill') || q.includes('subscription') || q.includes('commitment')) {
    if (unpaidBills.length === 0) {
      return `All upcoming bills are marked paid! You currently have ₹0 pending commitments, maximizing your Safe-to-Spend balance at ${fmt(spendability.safeToSpend)}.`;
    }
    const listText = unpaidBills
      .slice(0, 5)
      .map((b) => `• ${b.title}: ${fmt(b.amount)} (due ${b.dueDate})`)
      .join('\n');
    return (
      `You should reserve **${fmt(totalUnpaidBills)}** for ${unpaidBills.length} upcoming bills & subscriptions:\n` +
      `${listText}\n\n` +
      `MoneyAI already deducts this ${fmt(totalUnpaidBills)} from your Safe-to-Spend balance so you won't miss any due dates.`
    );
  }

  // 6. Where am I spending the most?
  if (q.includes('most') || q.includes('category') || q.includes('spending habit')) {
    const topThree = sortedCats
      .slice(0, 3)
      .map(([cat, amt], idx) => `${idx + 1}. **${cat}**: ${fmt(amt)}`)
      .join('\n');
    return (
      `Across your recent tracked expenses, your highest spending category is **${topCat ? topCat[0] : 'Food'}** (${topCat ? fmt(topCat[1]) : '₹0'}).\n\n` +
      `Top 3 Categories:\n${topThree}\n\n` +
      `Your daily spending standard deviation is ${fmt(reloadPrediction.stdDev)}, with a weighted moving average of ${fmt(reloadPrediction.wma7)}/day.`
    );
  }

  // 7. Predict next month expenses (Statistical Forecasting — NO ML)
  if (q.includes('predict') || q.includes('next month') || q.includes('forecast') || q.includes('reload')) {
    const projectedVariable = Math.round(reloadPrediction.avgDailySpending * 30);
    const recurringMonthly = bills
      .filter((b) => b.isRecurring)
      .reduce((s, b) => s + Number(b.amount || 0), 0);
    const totalProjected = projectedVariable + recurringMonthly;
    return (
      `Using MoneyAI's **deterministic statistical engine** (Weighted Moving Average ${fmt(reloadPrediction.wma7)}/day + Exponential Smoothing ${fmt(reloadPrediction.emaForecast)}/day, α=${settings.smoothingAlpha}):\n\n` +
      `• **Estimated Variable Spend (30 days):** ${fmt(projectedVariable)}\n` +
      `• **Recurring Bills & Subscriptions:** ${fmt(recurringMonthly)}\n` +
      `• **Total Next-Month Forecast:** **${fmt(totalProjected)}** (±${fmt(reloadPrediction.stdDev * 5)} variability)\n\n` +
      `Smart Reload Alert: ${reloadPrediction.message}`
    );
  }

  // 8. Savings / allocation recommendation
  if (q.includes('saving') || q.includes('allocate') || q.includes('split') || q.includes('emergency')) {
    const totalSplits = splits.reduce((s, sp) => s + Number(sp.amount || 0), 0);
    const reserveGap = Math.max(0, settings.emergencyReserveTarget - emergencyReserve);
    return (
      `You currently have ${fmt(totalSplits)} organized across ${splits.length} Money Splits, including **${fmt(emergencyReserve)}** in Emergency Reserve (target: ${fmt(settings.emergencyReserveTarget)}).\n\n` +
      `Recommended allocation rule for new income:\n` +
      `• **30%** Upcoming Bills (${fmt(totalUnpaidBills)} minimum)\n` +
      `• **25%** Daily Expenses\n` +
      `• **20%** Emergency Reserve (${reserveGap > 0 ? `${fmt(reserveGap)} remaining to target` : 'target met!'})\n` +
      `• **25%** Flexible Spending & Goals`
    );
  }

  // 9. Family wallet spending
  if (q.includes('family') || q.includes('mom') || q.includes('rohan') || q.includes('allowance')) {
    if (!familyWallet) {
      return `No Family Wallet is active right now. You can create one from My Wallets.`;
    }
    const members = familyWallet.members || [];
    const totalSpent = members.reduce((s, m) => s + Number(m.spent || 0), 0);
    const breakdown = members
      .map((m) => `• **${m.name}**: ${fmt(m.spent)} spent / ${fmt(m.monthlyAllocation)} allocated`)
      .join('\n');
    return (
      `Your **Family Wallet** has a balance of **${fmt(familyWallet.balance)}**, with **${fmt(totalSpent)}** spent so far across ${members.length} members:\n` +
      `${breakdown}\n\n` +
      `Upcoming family expenses total ${fmt((familyWallet.upcomingFamilyExpenses || []).reduce((s, e) => s + e.amount, 0))}.`
    );
  }

  // 10. Collaborative wallets
  if (q.includes('collab') || q.includes('trip') || q.includes('flat') || q.includes('shared')) {
    if (collaborativeWallets.length === 0) {
      return `You don't have any collaborated wallets yet. Create one under Collaborators or My Wallets.`;
    }
    const summary = collaborativeWallets
      .map((w) => {
        const expTotal = (w.sharedExpenses || []).reduce((s, e) => s + e.amount, 0);
        const pendingTotal = (w.collaborators || []).reduce((s, c) => s + (c.pending || 0), 0);
        return `• **${w.name}**: Balance ${fmt(w.balance)} | ${(w.collaborators || []).length} collaborators | Shared spend ${fmt(expTotal)}${pendingTotal > 0 ? ` | Pending contributions ${fmt(pendingTotal)}` : ''}`;
      })
      .join('\n');
    return `Here is your **Collaborated Wallets** summary:\n${summary}`;
  }

  // Default rich summary
  return (
    `Here's a live snapshot of your **MoneyAI Financial Ecosystem**:\n` +
    `• **Total Across ${wallets.length} Wallets:** ${fmt(totalAllWallets)} (Personal: ${fmt(personalWallet?.balance || 0)})\n` +
    `• **Safe to Spend Today:** **${fmt(spendability.safeToSpend)}** (${spendability.health})\n` +
    `• **Upcoming Commitments:** ${fmt(totalUnpaidBills)} across ${unpaidBills.length} bills\n` +
    `• **Emergency Reserve:** ${fmt(emergencyReserve)}\n` +
    `• **Smart Reload Runway:** ~${reloadPrediction.estimatedDaysLeft} days\n\n` +
    `Ask me things like *"Can I spend ₹2,000 today?"*, *"Show my family wallet spending"*, or *"Predict my expenses for next month."*`
  );
}
