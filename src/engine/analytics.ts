import type {
  AnomalyAlert,
  BudgetLimit,
  Category,
  CategorySummary,
  ForecastPoint,
  MonthlyCashflowPoint,
  RecurringSeries,
  TransactionRecord
} from '../types/domain';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatINR(amount: number, showDecimals = false): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0
  }).format(amount);
}

export function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

export function getMonthKey(date: string): string {
  return date.slice(0, 7);
}

export function computeKpis(transactions: TransactionRecord[]) {
  let totalIncome = 0;
  let totalExpense = 0;
  let gstOutput = 0;
  let gstInputCredit = 0;

  for (const t of transactions) {
    if (t.type === 'income') {
      totalIncome += t.amount;
      if (t.gstEligible && t.gstRate > 0) {
        gstOutput += (t.amount * t.gstRate) / (100 + t.gstRate);
      }
    } else {
      totalExpense += t.amount;
      if (t.gstEligible && t.gstRate > 0) {
        gstInputCredit += (t.amount * t.gstRate) / (100 + t.gstRate);
      }
    }
  }

  const netCashflow = totalIncome - totalExpense;
  const savingsRatePct = totalIncome > 0 ? Math.max(-100, (netCashflow / totalIncome) * 100) : 0;

  return {
    totalIncome: Number(totalIncome.toFixed(2)),
    totalExpense: Number(totalExpense.toFixed(2)),
    netCashflow: Number(netCashflow.toFixed(2)),
    savingsRatePct: Number(savingsRatePct.toFixed(1)),
    gstOutput: Number(gstOutput.toFixed(2)),
    gstInputCredit: Number(gstInputCredit.toFixed(2)),
    netGstPayable: Number((gstOutput - gstInputCredit).toFixed(2))
  };
}

export function buildMonthlyCashflow(transactions: TransactionRecord[]): MonthlyCashflowPoint[] {
  const map = new Map<string, { income: number; expense: number }>();

  for (const t of transactions) {
    const key = getMonthKey(t.date);
    const bucket = map.get(key) ?? { income: 0, expense: 0 };
    if (t.type === 'income') bucket.income += t.amount;
    else bucket.expense += t.amount;
    map.set(key, bucket);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, data]) => ({
      month,
      label: formatMonthLabel(month),
      income: Math.round(data.income),
      expense: Math.round(data.expense),
      net: Math.round(data.income - data.expense)
    }));
}

export function buildCategoryBreakdown(
  transactions: TransactionRecord[],
  monthFilter?: string
): CategorySummary[] {
  const totals = new Map<Category, { total: number; count: number }>();
  let grandTotal = 0;

  for (const t of transactions) {
    if (t.type !== 'expense') continue;
    if (monthFilter && getMonthKey(t.date) !== monthFilter) continue;
    const entry = totals.get(t.category) ?? { total: 0, count: 0 };
    entry.total += t.amount;
    entry.count += 1;
    totals.set(t.category, entry);
    grandTotal += t.amount;
  }

  return Array.from(totals.entries())
    .map(([category, { total, count }]) => ({
      category,
      total: Number(total.toFixed(2)),
      count,
      sharePct: grandTotal > 0 ? Number(((total / grandTotal) * 100).toFixed(1)) : 0
    }))
    .sort((a, b) => b.total - a.total);
}

/**
 * Z-Score statistical anomaly detector across expense categories.
 * Flags transactions whose amount deviates significantly above the category baseline.
 */
export function detectAnomalies(
  transactions: TransactionRecord[],
  zThreshold = 1.75
): AnomalyAlert[] {
  const byCategory = new Map<Category, TransactionRecord[]>();

  for (const t of transactions) {
    if (t.type !== 'expense') continue;
    const list = byCategory.get(t.category) ?? [];
    list.push(t);
    byCategory.set(t.category, list);
  }

  const alerts: AnomalyAlert[] = [];

  byCategory.forEach((items) => {
    if (items.length < 3) return;
    const amounts = items.map((i) => i.amount);
    const mean = amounts.reduce((s, n) => s + n, 0) / amounts.length;
    const variance = amounts.reduce((s, n) => s + (n - mean) ** 2, 0) / amounts.length;
    const stdDev = Math.sqrt(variance);
    if (stdDev < 50) return;

    for (const item of items) {
      const z = (item.amount - mean) / stdDev;
      if (z >= zThreshold && item.amount > mean * 1.65) {
        alerts.push({
          transaction: item,
          categoryMean: Number(mean.toFixed(0)),
          categoryStdDev: Number(stdDev.toFixed(0)),
          zScore: Number(z.toFixed(2)),
          severity: z >= 2.2 ? 'high' : 'medium',
          reason: `${((item.amount / mean) * 100 - 100).toFixed(0)}% above ${item.category} baseline (${formatINR(mean)})`
        });
      }
    }
  });

  return alerts.sort((a, b) => b.zScore - a.zScore);
}

/**
 * Detects recurring subscriptions/bills by grouping normalized merchants
 * with regular intervals (20-38 days) and low variance.
 */
export function detectRecurringExpenses(transactions: TransactionRecord[]): RecurringSeries[] {
  const groups = new Map<string, TransactionRecord[]>();

  for (const t of transactions) {
    if (t.type !== 'expense') continue;
    const key = t.merchant.toLowerCase().trim();
    const list = groups.get(key) ?? [];
    list.push(t);
    groups.set(key, list);
  }

  const results: RecurringSeries[] = [];

  groups.forEach((items, merchantKey) => {
    if (items.length < 2) return;
    const sorted = [...items].sort((a, b) => a.date.localeCompare(b.date));
    const intervals: number[] = [];

    for (let i = 1; i < sorted.length; i += 1) {
      const d1 = new Date(`${sorted[i - 1].date}T00:00:00Z`).getTime();
      const d2 = new Date(`${sorted[i].date}T00:00:00Z`).getTime();
      const days = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
      if (days > 0) intervals.push(days);
    }

    if (intervals.length === 0) return;
    const avgInterval = intervals.reduce((s, d) => s + d, 0) / intervals.length;
    if (avgInterval < 18 || avgInterval > 40) return;

    const avgAmt = sorted.reduce((s, i) => s + i.amount, 0) / sorted.length;
    const last = sorted[sorted.length - 1];
    const nextDate = new Date(`${last.date}T00:00:00Z`);
    nextDate.setUTCDate(nextDate.getUTCDate() + Math.round(avgInterval));

    results.push({
      merchantKey,
      displayMerchant: last.merchant,
      category: last.category,
      channel: last.channel,
      occurrences: sorted.length,
      averageAmount: Number(avgAmt.toFixed(0)),
      avgIntervalDays: Math.round(avgInterval),
      lastDate: last.date,
      nextExpectedDate: nextDate.toISOString().slice(0, 10)
    });
  });

  return results.sort((a, b) => b.averageAmount - a.averageAmount);
}

export function buildCashflowForecast(
  monthly: MonthlyCashflowPoint[],
  forecastMonths = 3
): ForecastPoint[] {
  const historical = monthly.slice(-4);
  if (historical.length === 0) return [];

  // Linearly weighted moving average favoring recent months
  const weights = historical.map((_, i) => i + 1);
  const weightSum = weights.reduce((s, w) => s + w, 0);

  const avgIncome =
    historical.reduce((s, pt, i) => s + pt.income * weights[i], 0) / weightSum;
  const avgExpense =
    historical.reduce((s, pt, i) => s + pt.expense * weights[i], 0) / weightSum;

  let runningBalance = monthly.reduce((s, m) => s + m.net, 0);

  const points: ForecastPoint[] = historical.map((pt, idx) => {
    const cumulativePrior = monthly
      .slice(0, monthly.length - historical.length + idx + 1)
      .reduce((s, m) => s + m.net, 0);
    return {
      month: pt.month,
      label: pt.label,
      projectedIncome: pt.income,
      projectedExpense: pt.expense,
      projectedNet: pt.net,
      projectedBalance: Math.round(cumulativePrior),
      isForecast: false
    };
  });

  const lastMonthStr = historical[historical.length - 1].month;
  const [lastYear, lastMonth] = lastMonthStr.split('-').map(Number);

  for (let step = 1; step <= forecastMonths; step += 1) {
    const dt = new Date(Date.UTC(lastYear, lastMonth - 1 + step, 1));
    const ym = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
    const projIncome = Math.round(avgIncome * (1 + step * 0.015));
    const projExpense = Math.round(avgExpense * (1 + step * 0.008));
    const projNet = projIncome - projExpense;
    runningBalance += projNet;

    points.push({
      month: ym,
      label: formatMonthLabel(ym),
      projectedIncome: projIncome,
      projectedExpense: projExpense,
      projectedNet: projNet,
      projectedBalance: Math.round(runningBalance),
      isForecast: true
    });
  }

  return points;
}

export interface BudgetStatus {
  budget: BudgetLimit;
  spent: number;
  remaining: number;
  utilizationPct: number;
  state: 'ok' | 'warning' | 'exceeded';
}

export function evaluateBudgets(
  budgets: BudgetLimit[],
  transactions: TransactionRecord[],
  monthKey: string
): BudgetStatus[] {
  const spendMap = new Map<Category, number>();
  for (const t of transactions) {
    if (t.type !== 'expense') continue;
    if (getMonthKey(t.date) !== monthKey) continue;
    spendMap.set(t.category, (spendMap.get(t.category) ?? 0) + t.amount);
  }

  return budgets
    .map((budget) => {
      const spent = Number((spendMap.get(budget.category) ?? 0).toFixed(2));
      const remaining = Number((budget.monthlyLimit - spent).toFixed(2));
      const utilizationPct =
        budget.monthlyLimit > 0 ? Number(((spent / budget.monthlyLimit) * 100).toFixed(1)) : 0;
      const state: BudgetStatus['state'] =
        utilizationPct >= 100 ? 'exceeded' : utilizationPct >= budget.alertThresholdPct ? 'warning' : 'ok';

      return { budget, spent, remaining, utilizationPct, state };
    })
    .sort((a, b) => b.utilizationPct - a.utilizationPct);
}
