import { lazy, Suspense } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Plus,
  ReceiptIndianRupee,
  ShieldCheck,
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
import { Reveal } from './motion/MotionPrimitives';
import { TiltCard } from './motion/TiltCard';

const LedgerSculpture3D = lazy(() => import('./motion/LedgerSculpture3D'));

interface OverviewViewProps {
  transactions: TransactionRecord[];
  anomalies: AnomalyAlert[];
  canCreate: boolean;
  canRunEtl: boolean;
  onOpenNew: () => void;
  onNavigate: (route: AppRoute) => void;
}

const BAR_COLORS = ['#0f766e', '#14b8a6', '#2c3e47', '#5c6f78', '#8a9ba3', '#cbd5e1'];

function HeroSculptureFallback() {
  return (
    <div className="hero-canvas-wrap" aria-hidden="true">
      <div className="vault-fallback">
        <div className="vault-stack-layer l3" />
        <div className="vault-stack-layer l2" />
        <div className="vault-stack-layer l1" />
      </div>
    </div>
  );
}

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
      {/* Cinematic 3D Architectural Hero Stage */}
      <Reveal>
        <section className="hero-stage" aria-label="LedgerCraft interactive hero">
          <div className="hero-copy">
            <span className="hero-eyebrow">
              <ShieldCheck size={13} />
              Zero-Upload · IndexedDB Vault
            </span>
            <h1 className="hero-title">Financial Overview</h1>
            <p className="hero-subtitle">
              Local-first 6-month ledger analytics, inclusive GST estimation, multi-stage CSV/JSON ETL, and real-time Z-score anomaly intelligence — running privately inside your browser.
            </p>
            <div className="hero-actions">
              <button
                id="btn-new-txn-overview"
                type="button"
                className="btn hero-btn-primary"
                disabled={!canCreate}
                onClick={onOpenNew}
              >
                <Plus size={15} />
                New Transaction
              </button>
              <button
                id="btn-go-etl"
                type="button"
                className="btn hero-btn-secondary"
                disabled={!canRunEtl}
                onClick={() => onNavigate('etl')}
              >
                <Upload size={15} />
                Import CSV / JSON
              </button>
            </div>
            <div className="hero-stats-strip">
              <div className="hero-stat-item">
                <span className="hero-stat-k">Records</span>
                <span className="hero-stat-v">{transactions.length}</span>
              </div>
              <div className="hero-stat-item">
                <span className="hero-stat-k">Margin</span>
                <span className="hero-stat-v">{kpis.savingsRatePct}%</span>
              </div>
              <div className="hero-stat-item">
                <span className="hero-stat-k">Anomalies</span>
                <span className="hero-stat-v">{anomalies.length}</span>
              </div>
              <div className="hero-stat-item">
                <span className="hero-stat-k">Security</span>
                <span className="hero-stat-v">AES-256 · SHA-256</span>
              </div>
            </div>
          </div>

          <Suspense fallback={<HeroSculptureFallback />}>
            <LedgerSculpture3D />
          </Suspense>
        </section>
      </Reveal>

      {/* 3D Tilt KPI Row */}
      <Reveal delay={0.05}>
        <section className="grid-kpi" aria-label="Key financial metrics">
          <TiltCard>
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
          </TiltCard>

          <TiltCard>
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
          </TiltCard>

          <TiltCard>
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
          </TiltCard>

          <TiltCard>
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
          </TiltCard>
        </section>
      </Reveal>

      {/* Main Chart + Category Split */}
      <Reveal delay={0.1}>
        <div className="grid-main-side">
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Monthly Cashflow Trend</h2>
                <p className="card-caption">Gross inflows vs operating outflows (INR)</p>
              </div>
              <span className="badge badge-neutral">{monthly.length} months</span>
            </div>

            <div style={{ width: '100%', height: 274 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,38,42,0.08)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#5c6f78', fontSize: 12 }}
                    axisLine={{ stroke: 'rgba(15,38,42,0.12)' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                    tick={{ fill: '#5c6f78', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={56}
                  />
                  <Tooltip
                    formatter={(value: number) => formatINR(value)}
                    contentStyle={{
                      borderRadius: 10,
                      border: '1px solid rgba(15,38,42,0.12)',
                      background: 'rgba(255,255,255,0.95)',
                      backdropFilter: 'blur(12px)',
                      fontSize: 12.5,
                      boxShadow: '0 14px 32px rgba(7,25,26,0.12)'
                    }}
                  />
                  <Bar dataKey="income" name="Inflow" fill="#0f766e" radius={[6, 6, 0, 0]} maxBarSize={34} />
                  <Bar dataKey="expense" name="Outflow" fill="#94a3b8" radius={[6, 6, 0, 0]} maxBarSize={34} />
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
                    <span style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>{cat.category}</span>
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
      </Reveal>

      {/* Anomalies + Recent Activity */}
      <Reveal delay={0.14}>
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
      </Reveal>
    </div>
  );
}
