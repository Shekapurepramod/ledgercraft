import { useEffect, useMemo, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BudgetsView } from './components/BudgetsView';
import { DocsReportView } from './components/DocsReportView';
import { EtlStudioView } from './components/EtlStudioView';
import { OverviewView } from './components/OverviewView';
import { SecurityAuditView } from './components/SecurityAuditView';
import { Sidebar } from './components/Sidebar';
import { TransactionModal } from './components/TransactionModal';
import { TransactionsView } from './components/TransactionsView';
import { detectAnomalies } from './engine/analytics';
import { useLedgerStore, type TransactionDraft } from './hooks/useLedgerStore';
import type { AppRoute, TransactionRecord } from './types/domain';

const VALID_ROUTES: AppRoute[] = ['overview', 'transactions', 'etl', 'budgets', 'security', 'docs'];

function readRouteFromHash(): AppRoute {
  const cleaned = window.location.hash.replace(/^#\/?/, '').trim() as AppRoute;
  return VALID_ROUTES.includes(cleaned) ? cleaned : 'overview';
}

export default function App() {
  const store = useLedgerStore();
  const [route, setRoute] = useState<AppRoute>(() => readRouteFromHash());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTxn, setEditingTxn] = useState<TransactionRecord | null>(null);

  useEffect(() => {
    const onHash = () => setRoute(readRouteFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.location.hash = `#/${next}`;
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const anomalies = useMemo(() => detectAnomalies(store.transactions), [store.transactions]);

  const openNewModal = () => {
    setEditingTxn(null);
    setModalOpen(true);
  };

  const openEditModal = (txn: TransactionRecord) => {
    setEditingTxn(txn);
    setModalOpen(true);
  };

  const handleModalSubmit = async (draft: TransactionDraft) => {
    if (editingTxn) {
      return store.updateTransaction(editingTxn, draft);
    }
    return store.addTransaction(draft);
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeRoute={route}
        onNavigate={navigate}
        role={store.role}
        onRoleChange={(r) => void store.switchRole(r)}
        anomalyCount={anomalies.length}
        dbBackend={store.performanceSnapshot.dbBackend}
        recordCount={store.transactions.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="main-area">
        <header className="mobile-topbar">
          <button
            type="button"
            className="icon-btn"
            aria-label="Open navigation menu"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu size={20} />
          </button>
          <span style={{ fontWeight: 700, fontSize: 15 }}>LedgerCraft</span>
          <span className="badge badge-brand" style={{ fontSize: 10 }}>
            {store.role}
          </span>
        </header>

        <main className="page-container">
          {store.loading ? (
            <div className="empty-state" style={{ paddingTop: 90 }}>
              <h3>Initializing local IndexedDB workspace…</h3>
              <p>Loading ledger documents and verifying schema indexes.</p>
            </div>
          ) : (
            <>
              {route === 'overview' && (
                <OverviewView
                  transactions={store.transactions}
                  anomalies={anomalies}
                  canCreate={store.permissions.canCreateTransaction}
                  canRunEtl={store.permissions.canRunEtl}
                  onOpenNew={openNewModal}
                  onNavigate={navigate}
                />
              )}

              {route === 'transactions' && (
                <TransactionsView
                  transactions={store.transactions}
                  permissions={store.permissions}
                  onAdd={openNewModal}
                  onEdit={openEditModal}
                  onDelete={(txn) => void store.deleteTransaction(txn)}
                  onNotify={store.notify}
                />
              )}

              {route === 'etl' && (
                <EtlStudioView
                  existingFingerprints={store.existingFingerprints}
                  etlJobs={store.etlJobs}
                  permissions={store.permissions}
                  onCommit={store.commitEtlBatch}
                  onNotify={store.notify}
                />
              )}

              {route === 'budgets' && (
                <BudgetsView
                  transactions={store.transactions}
                  budgets={store.budgets}
                  permissions={store.permissions}
                  onSaveBudget={store.upsertBudget}
                />
              )}

              {route === 'security' && (
                <SecurityAuditView
                  role={store.role}
                  permissions={store.permissions}
                  transactions={store.transactions}
                  budgets={store.budgets}
                  etlJobs={store.etlJobs}
                  auditLogs={store.auditLogs}
                  chainResult={store.chainResult}
                  perf={store.performanceSnapshot}
                  onVerifyChain={store.runIntegrityCheck}
                  onVaultRestore={store.restoreFromVault}
                  onVaultExportAudit={store.recordVaultExportAudit}
                  onResetDemo={store.resetDemoData}
                  onNotify={store.notify}
                />
              )}

              {route === 'docs' && <DocsReportView />}
            </>
          )}
        </main>
      </div>

      <TransactionModal
        open={modalOpen}
        editing={editingTxn}
        onClose={() => setModalOpen(false)}
        onSubmit={handleModalSubmit}
      />

      {/* Toast Notifications */}
      <div className="toast-stack" aria-live="polite" aria-atomic="true">
        {store.toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.tone}`}>
            <span style={{ flex: 1 }}>{toast.message}</span>
            <button
              type="button"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'inherit',
                cursor: 'pointer',
                padding: 0,
                display: 'flex'
              }}
              aria-label="Dismiss notification"
              onClick={() => store.dismissToast(toast.id)}
            >
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
