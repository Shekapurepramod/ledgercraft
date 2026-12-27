import { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { formatINR } from '../engine/analytics';
import { ALL_CATEGORIES } from '../engine/categorizer';
import { exportTransactionsToCsv } from '../engine/security';
import type { RolePermissions, TransactionRecord } from '../types/domain';

interface TransactionsViewProps {
  transactions: TransactionRecord[];
  permissions: RolePermissions;
  onAdd: () => void;
  onEdit: (txn: TransactionRecord) => void;
  onDelete: (txn: TransactionRecord) => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

const PAGE_SIZE = 12;

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function TransactionsView({
  transactions,
  permissions,
  onAdd,
  onEdit,
  onDelete,
  onNotify
}: TransactionsViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [channelFilter, setChannelFilter] = useState('all');
  const [gstOnly, setGstOnly] = useState(false);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (channelFilter !== 'all' && t.channel !== channelFilter) return false;
      if (gstOnly && !t.gstEligible) return false;
      if (
        q &&
        !`${t.merchant} ${t.description} ${t.category} ${t.source} ${t.date}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [transactions, search, typeFilter, categoryFilter, channelFilter, gstOnly]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const filteredSum = useMemo(
    () =>
      filtered.reduce((acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount), 0),
    [filtered]
  );

  const handleExportCsv = () => {
    const csv = exportTransactionsToCsv(filtered);
    downloadFile('ledgercraft_export.csv', csv, 'text/csv;charset=utf-8;');
    onNotify(`Exported ${filtered.length} rows (CSV formula-injection neutralized).`, 'success');
  };

  const handleExportJson = () => {
    downloadFile(
      'ledgercraft_export.json',
      JSON.stringify(filtered, null, 2),
      'application/json'
    );
    onNotify(`Exported ${filtered.length} rows as JSON.`, 'success');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Transactions Ledger</h1>
          <p className="page-subtitle">
            {filtered.length} matching records · Net sum{' '}
            <strong className="mono">{formatINR(filteredSum, true)}</strong>
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!permissions.canExportData || filtered.length === 0}
            onClick={handleExportCsv}
          >
            <Download size={15} />
            Safe CSV
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!permissions.canExportData || filtered.length === 0}
            onClick={handleExportJson}
          >
            <Download size={15} />
            JSON
          </button>
          <button
            id="btn-add-transaction"
            type="button"
            className="btn btn-primary"
            disabled={!permissions.canCreateTransaction}
            onClick={onAdd}
          >
            <Plus size={15} />
            Add Entry
          </button>
        </div>
      </div>

      <section className="card">
        <div className="toolbar">
          <div className="input-wrap">
            <Search size={15} className="input-icon" />
            <input
              id="txn-search"
              type="search"
              className="input with-icon"
              placeholder="Search merchant, description, source, or date..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            aria-label="Filter by type"
            className="select filter-select"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>

          <select
            aria-label="Filter by category"
            className="select filter-select"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All categories</option>
            {ALL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by channel"
            className="select filter-select"
            value={channelFilter}
            onChange={(e) => {
              setChannelFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All channels</option>
            <option value="UPI">UPI</option>
            <option value="NEFT">NEFT</option>
            <option value="IMPS">IMPS</option>
            <option value="CARD">CARD</option>
            <option value="BANK">BANK</option>
            <option value="CASH">CASH</option>
          </select>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={gstOnly}
              onChange={(e) => {
                setGstOnly(e.target.checked);
                setPage(1);
              }}
            />
            GST eligible
          </label>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Merchant &amp; Memo</th>
                <th>Category</th>
                <th>Channel</th>
                <th>GST</th>
                <th>Source</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <div className="empty-state">
                      <h3>No matching transactions</h3>
                      <p>Adjust filters or import a bank statement via the ETL Pipeline.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginated.map((txn) => (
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
                    <td>
                      {txn.gstEligible ? (
                        <span className="badge badge-brand">{txn.gstRate}%</span>
                      ) : (
                        <span style={{ color: 'var(--ink-muted)', fontSize: 12 }}>—</span>
                      )}
                    </td>
                    <td style={{ fontSize: 11.5, color: 'var(--ink-tertiary)' }}>
                      <span title={`SHA-256 fingerprint: ${txn.fingerprint}`}>{txn.source}</span>
                    </td>
                    <td className={`num ${txn.type === 'income' ? 'amount-income' : 'amount-expense'}`}>
                      {txn.type === 'income' ? '+' : '−'}
                      {formatINR(txn.amount, true)}
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Edit ${txn.merchant}`}
                        title={
                          permissions.canEditTransaction
                            ? 'Edit transaction'
                            : 'Read-only role cannot edit'
                        }
                        disabled={!permissions.canEditTransaction}
                        onClick={() => onEdit(txn)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        aria-label={`Delete ${txn.merchant}`}
                        title={
                          permissions.canDeleteTransaction
                            ? 'Delete transaction'
                            : 'Only Owner / Admin can delete'
                        }
                        disabled={!permissions.canDeleteTransaction}
                        onClick={() => onDelete(txn)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <span>
            Showing {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length}
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>
            <span className="btn btn-ghost btn-sm" style={{ cursor: 'default' }}>
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
