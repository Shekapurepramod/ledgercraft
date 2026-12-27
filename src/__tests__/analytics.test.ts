import { describe, expect, it } from 'vitest';
import {
  buildCashflowForecast,
  buildCategoryBreakdown,
  buildMonthlyCashflow,
  computeKpis,
  detectAnomalies,
  detectRecurringExpenses,
  evaluateBudgets
} from '../engine/analytics';
import type { BudgetLimit, TransactionRecord } from '../types/domain';

function makeTxn(partial: Partial<TransactionRecord> & Pick<TransactionRecord, 'id' | 'date' | 'amount' | 'type' | 'category' | 'merchant'>): TransactionRecord {
  return {
    description: partial.merchant,
    channel: 'UPI',
    gstEligible: false,
    gstRate: 0,
    source: 'test',
    fingerprint: `fp_${partial.id}`,
    createdAt: `${partial.date}T00:00:00Z`,
    updatedAt: `${partial.date}T00:00:00Z`,
    ...partial
  };
}

describe('Analytics & Forecasting Engine', () => {
  it('computes cashflow KPIs and inclusive GST input/output estimates', () => {
    const txns = [
      makeTxn({ id: '1', date: '2026-12-01', amount: 118000, type: 'income', category: 'Revenue', merchant: 'Client A', gstEligible: true, gstRate: 18 }),
      makeTxn({ id: '2', date: '2026-12-02', amount: 11800, type: 'expense', category: 'Cloud & SaaS', merchant: 'AWS', gstEligible: true, gstRate: 18 })
    ];
    const kpis = computeKpis(txns);
    expect(kpis.totalIncome).toBe(118000);
    expect(kpis.totalExpense).toBe(11800);
    expect(kpis.netCashflow).toBe(106200);
    expect(kpis.gstOutput).toBe(18000);
    expect(kpis.gstInputCredit).toBe(1800);
    expect(kpis.netGstPayable).toBe(16200);
  });

  it('detects statistical Z-score expense spikes within a category', () => {
    const txns = [
      makeTxn({ id: '1', date: '2026-07-07', amount: 1000, type: 'expense', category: 'Cloud & SaaS', merchant: 'AWS' }),
      makeTxn({ id: '2', date: '2026-08-07', amount: 1050, type: 'expense', category: 'Cloud & SaaS', merchant: 'AWS' }),
      makeTxn({ id: '3', date: '2026-09-07', amount: 980, type: 'expense', category: 'Cloud & SaaS', merchant: 'AWS' }),
      makeTxn({ id: '4', date: '2026-10-07', amount: 1020, type: 'expense', category: 'Cloud & SaaS', merchant: 'AWS' }),
      makeTxn({ id: '5', date: '2026-11-07', amount: 1010, type: 'expense', category: 'Cloud & SaaS', merchant: 'AWS' }),
      makeTxn({ id: '6', date: '2026-12-07', amount: 5200, type: 'expense', category: 'Cloud & SaaS', merchant: 'AWS' })
    ];
    const alerts = detectAnomalies(txns);
    expect(alerts).toHaveLength(1);
    expect(alerts[0].transaction.id).toBe('6');
    expect(alerts[0].zScore).toBeGreaterThan(1.75);
  });

  it('identifies monthly recurring commitments and projects 3-month runway', () => {
    const txns = [
      makeTxn({ id: '1', date: '2026-09-05', amount: 5000, type: 'expense', category: 'Rent', merchant: 'Cowork' }),
      makeTxn({ id: '2', date: '2026-10-05', amount: 5000, type: 'expense', category: 'Rent', merchant: 'Cowork' }),
      makeTxn({ id: '3', date: '2026-11-05', amount: 5000, type: 'expense', category: 'Rent', merchant: 'Cowork' }),
      makeTxn({ id: '4', date: '2026-09-01', amount: 20000, type: 'income', category: 'Revenue', merchant: 'Client' }),
      makeTxn({ id: '5', date: '2026-10-01', amount: 22000, type: 'income', category: 'Revenue', merchant: 'Client' }),
      makeTxn({ id: '6', date: '2026-11-01', amount: 24000, type: 'income', category: 'Revenue', merchant: 'Client' })
    ];
    const recurring = detectRecurringExpenses(txns);
    expect(recurring).toHaveLength(1);
    expect(recurring[0].avgIntervalDays).toBeGreaterThanOrEqual(30);

    const monthly = buildMonthlyCashflow(txns);
    const forecast = buildCashflowForecast(monthly, 3);
    expect(forecast).toHaveLength(6); // 3 historical + 3 forecast
    expect(forecast[5].isForecast).toBe(true);
    expect(forecast[5].projectedBalance).toBeGreaterThan(forecast[2].projectedBalance);
  });

  it('evaluates category budget thresholds and share percentages', () => {
    const txns = [
      makeTxn({ id: '1', date: '2026-12-03', amount: 8500, type: 'expense', category: 'Marketing', merchant: 'Meta' }),
      makeTxn({ id: '2', date: '2026-12-04', amount: 1500, type: 'expense', category: 'Food & Dining', merchant: 'Zomato' })
    ];
    const breakdown = buildCategoryBreakdown(txns, '2026-12');
    expect(breakdown[0].category).toBe('Marketing');
    expect(breakdown[0].sharePct).toBe(85);

    const budgets: BudgetLimit[] = [
      { id: 'b1', category: 'Marketing', monthlyLimit: 10000, alertThresholdPct: 80, updatedAt: '' },
      { id: 'b2', category: 'Food & Dining', monthlyLimit: 1000, alertThresholdPct: 80, updatedAt: '' }
    ];
    const evaluated = evaluateBudgets(budgets, txns, '2026-12');
    expect(evaluated.find((b) => b.budget.category === 'Marketing')?.state).toBe('warning');
    expect(evaluated.find((b) => b.budget.category === 'Food & Dining')?.state).toBe('exceeded');
  });
});
