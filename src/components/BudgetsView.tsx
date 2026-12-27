import { useMemo, useState } from 'react';
import { CalendarClock, Save } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  buildCashflowForecast,
  buildMonthlyCashflow,
  detectRecurringExpenses,
  evaluateBudgets,
  formatINR,
  formatMonthLabel,
  getMonthKey
} from '../engine/analytics';
import type { BudgetLimit, Category, RolePermissions, TransactionRecord } from '../types/domain';

interface BudgetsViewProps {
  transactions: TransactionRecord[];
  budgets: BudgetLimit[];
  permissions: RolePermissions;
  onSaveBudget: (category: Category, limit: number, thresholdPct: number) => Promise<boolean>;
}

export function BudgetsView({ transactions, budgets, permissions, onSaveBudget }: BudgetsViewProps) {
  const availableMonths = useMemo(() => {
    const set = new Set(transactions.map((t) => getMonthKey(t.date)));
    return Array.from(set).sort().reverse();
  }, [transactions]);

  const [selectedMonth, setSelectedMonth] = useState(availableMonths[0] ?? '2026-12');
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [editLimit, setEditLimit] = useState('');
  const [editThreshold, setEditThreshold] = useState('80');

  const activeMonth = availableMonths.includes(selectedMonth)
    ? selectedMonth
    : availableMonths[0] ?? '2026-12';

  const budgetStatuses = useMemo(
    () => evaluateBudgets(budgets, transactions, activeMonth),
    [budgets, transactions, activeMonth]
  );

  const recurring = useMemo(() => detectRecurringExpenses(transactions), [transactions]);
  const monthly = useMemo(() => buildMonthlyCashflow(transactions), [transactions]);
  const forecast = useMemo(() => buildCashflowForecast(monthly, 3), [monthly]);

  const totalMonthlyRecurring = recurring.reduce((s, r) => s + r.averageAmount, 0);

  const startEdit = (b: BudgetLimit) => {
    setEditingCat(b.category);
    setEditLimit(String(b.monthlyLimit));
    setEditThreshold(String(b.alertThresholdPct));
  };

  const commitEdit = async (category: Category) => {
    const limitNum = Number(editLimit);
    const thresholdNum = Number(editThreshold);
    if (!Number.isFinite(limitNum) || limitNum <= 0) return;
    await onSaveBudget(category, limitNum, thresholdNum || 80);
    setEditingCat(null);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Budgets &amp; Cashflow Forecast</h1>
          <p className="page-subtitle">
            Monthly category guardrails, recurring commitment detection, and 90-day weighted runway projection.
          </p>
        </div>
        <select
          aria-label="Select budget month"
          className="select filter-select"
          value={activeMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
        >
          {availableMonths.map((m) => (
            <option key={m} value={m}>
              {formatMonthLabel(m)}
            </option>
          ))}
        </select>
      </div>

      {/* Forecast Chart */}
      <section className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Cumulative Cashflow Runway (Actual + 3-Month Forecast)</h2>
            <p className="card-caption">
              Linearly weighted moving average over the most recent 4 months (projected net balance in INR)
            </p>
          </div>
          <span className="badge badge-info">Weighted Forecast</span>
        </div>

        <div style={{ width: '100%', height: 260 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={forecast} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="runwayGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0f766e" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#0f766e" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e7ec" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#667085', fontSize: 12 }}
                axisLine={{ stroke: '#e4e7ec' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                tick={{ fill: '#667085', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={62}
              />
              <Tooltip
                formatter={(value: number, name: string) => [formatINR(value), name]}
                contentStyle={{
                  borderRadius: 8,
                  border: '1px solid #e4e7ec',
                  fontSize: 12.5
                }}
              />
              <Area
                type="monotone"
                dataKey="projectedBalance"
                name="Projected Balance"
                stroke="#0f766e"
                strokeWidth={2.5}
                fill="url(#runwayGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Budget Cards */}
      <section className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Category Budget Guardrails — {formatMonthLabel(activeMonth)}</h2>
            <p className="card-caption">Track real spending vs configured thresholds and edit limits inline.</p>
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: 0 }}>
          {budgetStatuses.map(({ budget, spent, remaining, utilizationPct, state }) => (
            <div
              key={budget.id}
              className="card card-tight"
              style={{ boxShadow: 'none', background: 'var(--bg-surface-muted)' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong style={{ fontSize: 14, color: 'var(--ink-primary)' }}>{budget.category}</strong>
                <span
                  className={`badge ${
                    state === 'exceeded'
                      ? 'badge-danger'
                      : state === 'warning'
                        ? 'badge-warning'
                        : 'badge-success'
                  }`}
                >
                  {utilizationPct}% used
                </span>
              </div>

              <div className="progress-track" style={{ marginBottom: 8 }}>
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(100, utilizationPct)}%`,
                    background:
                      state === 'exceeded'
                        ? '#be123c'
                        : state === 'warning'
                          ? '#b45309'
                          : '#0f766e'
                  }}
                />
              </div>

              {editingCat === budget.category ? (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 8 }}>
                  <input
                    type="number"
                    aria-label="Monthly budget limit"
                    className="input mono"
                    style={{ width: 120, height: 32 }}
                    value={editLimit}
                    onChange={(e) => setEditLimit(e.target.value)}
                  />
                  <input
                    type="number"
                    aria-label="Alert threshold percent"
                    className="input mono"
                    style={{ width: 76, height: 32 }}
                    value={editThreshold}
                    min={50}
                    max={100}
                    onChange={(e) => setEditThreshold(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => void commitEdit(budget.category)}
                  >
                    <Save size={13} />
                    Save
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setEditingCat(null)}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
                  <span className="mono" style={{ color: 'var(--ink-secondary)' }}>
                    {formatINR(spent)} / {formatINR(budget.monthlyLimit)}
                    <span style={{ color: 'var(--ink-tertiary)' }}>
                      {' '}
                      ({remaining >= 0 ? `${formatINR(remaining)} left` : `${formatINR(Math.abs(remaining))} over`})
                    </span>
                  </span>
                  {permissions.canEditBudgets && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => startEdit(budget)}
                    >
                      Edit
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Recurring Bills */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <CalendarClock size={17} color="#0f766e" />
              Detected Recurring Commitments
            </h2>
            <p className="card-caption">
              Automatically identified merchants billing on regular 18–40 day cycles
            </p>
          </div>
          <span className="badge badge-brand mono">
            ~{formatINR(totalMonthlyRecurring)} / mo
          </span>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Merchant</th>
                <th>Category</th>
                <th>Channel</th>
                <th>Occurrences</th>
                <th>Avg Cycle</th>
                <th>Next Expected</th>
                <th style={{ textAlign: 'right' }}>Avg Amount</th>
              </tr>
            </thead>
            <tbody>
              {recurring.map((item) => (
                <tr key={item.merchantKey}>
                  <td style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>{item.displayMerchant}</td>
                  <td><span className="badge badge-neutral">{item.category}</span></td>
                  <td className="mono" style={{ fontSize: 12 }}>{item.channel}</td>
                  <td className="mono">{item.occurrences}</td>
                  <td className="mono">{item.avgIntervalDays}d</td>
                  <td className="mono" style={{ fontSize: 12 }}>{item.nextExpectedDate}</td>
                  <td className="num amount-expense">{formatINR(item.averageAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
