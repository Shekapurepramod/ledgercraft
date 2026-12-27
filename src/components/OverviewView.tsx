import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Plus,
  ReceiptIndianRupee,
  TrendingUp,
  Upload
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  buildCategoryBreakdown,
  buildMonthlyCashflow,
  computeKpis,
  formatINR
} from '../engine/analytics';
import type { AnomalyAlert, AppRoute, TransactionRecord } from '../types/domain';

interface OverviewViewProps {
  transactions: TransactionRecord[];
  anomalies: AnomalyAlert[];
  canCreate: boolean;
  canRunEtl: boolean;
  onOpenNew: () => void;
  onNavigate: (route: AppRoute) => void;
}

const BAR_COLORS = ['#0f766e', '#14b8a6', '#334155', '#64748b', '#94a3b8', '#cbd5e1'];

export function OverviewView({
  transactions,
  anomalies,
  canCreate,
  canRunEtl,
  onOpenNew,
  onNavigate
}: OverviewViewProps) {
  const kpis = computeKpis(transactions);
  const monthly = buildMonthlyCashflow(transactions);
  const categories = buildCategoryBreakdown(transactions).slice(0, 6);
  const recent = transactions.slice(0, 6);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Financial Overview</h1>
          <p className="page-subtitle">
            Local-first 6-month ledger analytics, GST position, and statistical anomaly signals.
          </p>
        </div>
        <div className="header-actions">
          <button
            id="btn-go-etl"
            type="button"
            className="btn btn-secondary"
            disabled={!canRunEtl}
            onClick={() => onNavigate('etl')}
          >
            <Upload size={15} />
            Import CSV / JSON
          </button>
          <button
            id="btn-new-txn-overview"
            type="button"
            className="btn btn-primary"
            disabled={!canCreate}
            onClick={onOpenNew}
          >
            <Plus size={15} />
            New Transaction
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <section className="grid-kpi" aria-label="Key financial metrics">
        <div className="kpi-card">
          <div className="kpi-top">
            <span>Total Inflow</span>
            <ArrowUpRight size={16} color="#047857" />
          </div>
          <div className="kpi-value">{formatINR(kpis.totalIncome)}</div>
          <div className="kpi-meta">
            <span className="badge badge-success">Income</span>
            <span>{transactions.filter((t) => t.type === 'income').length} credits</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Total Outflow</span>
            <ArrowDownRight size={16} color="#be123c" />
          </div>
          <div className="kpi-value">{formatINR(kpis.totalExpense)}</div>
          <div className="kpi-meta">
            <span className="badge badge-neutral">Expense</span>
            <span>{transactions.filter((t) => t.type === 'expense').length} debits</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Net Cashflow</span>
            <TrendingUp size={16} color="#0f766e" />
          </div>
          <div className="kpi-value">{formatINR(kpis.netCashflow)}</div>
          <div className="kpi-meta" style={{ flexWrap: 'nowrap', whiteSpace: 'nowrap' }}>
            <span className={`badge ${kpis.netCashflow >= 0 ? 'badge-brand' : 'badge-danger'}`}>
              {kpis.savingsRatePct}% margin
            </span>
            <span>6-month net</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Est. Net GST Payable</span>
            <ReceiptIndianRupee size={16} color="#475467" />
          </div>
          <div className="kpi-value">{formatINR(Math.max(0, kpis.netGstPayable))}</div>
          <div className="kpi-meta">
            <span>ITC {formatINR(kpis.gstInputCredit)}</span>
            <span>· Out {formatINR(kpis.gstOutput)}</span>
          </div>
        </div>
      </section>

      {/* Main Chart + Category Split */}
      <div className="grid-main-side">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Monthly Cashflow Trend</h2>
              <p className="card-caption">Gross inflows vs operating outflows (INR)</p>
            </div>
            <span className="badge badge-neutral">{monthly.length} months</span>
          </div>

          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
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
                  width={56}
                />
                <Tooltip
                  formatter={(value: number) => formatINR(value)}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #e4e7ec',
                    fontSize: 12.5,
                    boxShadow: '0 8px 20px rgba(16,24,40,0.08)'
                  }}
                />
                <Bar dataKey="income" name="Inflow" fill="#0f766e" radius={[5, 5, 0, 0]} maxBarSize={32} />
                <Bar dataKey="expense" name="Outflow" fill="#94a3b8" radius={[5, 5, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Top Expense Categories</h2>
              <p className="card-caption">Share of total cumulative outflow</p>
            </div>
          </div>

          <div className="stack-sm">
            {categories.map((cat, idx) => (
              <div key={cat.category} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ fontWeight: 500, color: 'var(--ink-primary)' }}>{cat.category}</span>
                  <span className="mono" style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                    {formatINR(cat.total)}{' '}
                    <span style={{ color: 'var(--ink-muted)' }}>({cat.sharePct}%)</span>
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${Math.min(100, cat.sharePct * 2)}%`,
                      background: BAR_COLORS[idx % BAR_COLORS.length]
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Anomalies + Recent Activity */}
      <div className="grid-main-side">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent Ledger Activity</h2>
              <p className="card-caption">Latest verified transactions stored in IndexedDB</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('transactions')}
            >
              View all →
            </button>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Merchant</th>
                  <th>Category</th>
                  <th>Channel</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((txn) => (
                  <tr key={txn.id}>
                    <td className="mono" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                      {txn.date}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>{txn.merchant}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-tertiary)' }}>{txn.description}</div>
                    </td>
                    <td>
                      <span className="badge badge-neutral">{txn.category}</span>
                    </td>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {txn.channel}
                    </td>
                    <td className={`num ${txn.type === 'income' ? 'amount-income' : 'amount-expense'}`}>
                      {txn.type === 'income' ? '+' : '−'}
                      {formatINR(txn.amount, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Anomaly Detection</h2>
              <p className="card-caption">Z-score outlier spikes vs category mean</p>
            </div>
            <span className={`badge ${anomalies.length > 0 ? 'badge-warning' : 'badge-success'}`}>
              {anomalies.length} alert{anomalies.length === 1 ? '' : 's'}
            </span>
          </div>

          {anomalies.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px 12px' }}>
              <p>No statistical expense outliers detected.</p>
            </div>
          ) : (
            <div className="stack-sm">
              {anomalies.slice(0, 4).map((alert) => (
                <div key={alert.transaction.id} className="alert-item">
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <AlertTriangle
                      size={16}
                      color={alert.severity === 'high' ? '#be123c' : '#b45309'}
                      style={{ flexShrink: 0, marginTop: 2 }}
                    />
                    <div>
                      <div className="alert-title">{alert.transaction.merchant}</div>
                      <div className="alert-desc">{alert.reason}</div>
                      <div className="alert-desc mono" style={{ marginTop: 4 }}>
                        {alert.transaction.date} · z = {alert.zScore}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`badge ${alert.severity === 'high' ? 'badge-danger' : 'badge-warning'}`}
                  >
                    {formatINR(alert.transaction.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
