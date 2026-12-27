import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  clearStore,
  deleteRecord,
  getAllRecords,
  getDatabaseBackendName,
  putBatch,
  putRecord
} from '../db/indexedDb';
import { generateSeedBundle } from '../db/seedData';
import {
  computeTransactionFingerprint,
  createAuditEntry,
  ROLE_PERMISSIONS,
  verifyAuditChain,
  type ChainVerificationResult
} from '../engine/security';
import type {
  AuditAction,
  AuditLogEntry,
  BudgetLimit,
  Category,
  EtlJobRecord,
  PaymentChannel,
  PerformanceSnapshot,
  TransactionRecord,
  TransactionType,
  UserRole
} from '../types/domain';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'warning' | 'info';
}

export interface TransactionDraft {
  date: string;
  merchant: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: Category;
  channel: PaymentChannel;
  gstEligible: boolean;
  gstRate: number;
}

export function useLedgerStore() {
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [budgets, setBudgets] = useState<BudgetLimit[]>([]);
  const [etlJobs, setEtlJobs] = useState<EtlJobRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [role, setRoleState] = useState<UserRole>('admin');
  const [chainResult, setChainResult] = useState<ChainVerificationResult | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const perfRef = useRef({ lastQueryMs: 0, lastEtlMs: 0, lastHashVerifyMs: 0 });
  const permissions = ROLE_PERMISSIONS[role];

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const appendAudit = useCallback(
    async (
      currentLogs: AuditLogEntry[],
      actorRole: UserRole,
      action: AuditAction,
      entityType: AuditLogEntry['entityType'],
      entityId: string,
      summary: string
    ) => {
      const sorted = [...currentLogs].sort((a, b) => a.sequence - b.sequence);
      const last = sorted.length > 0 ? sorted[sorted.length - 1] : null;
      const entry = await createAuditEntry({
        previous: last,
        actorRole,
        action,
        entityType,
        entityId,
        summary
      });
      await putRecord('audit_logs', entry);
      const nextLogs = [...sorted, entry];
      setAuditLogs(nextLogs);
      return nextLogs;
    },
    []
  );

  // Initial load & auto-seed on first visit
  useEffect(() => {
    let active = true;
    (async () => {
      const t0 = performance.now();
      let [txns, buds, jobs, audits] = await Promise.all([
        getAllRecords('transactions'),
        getAllRecords('budgets'),
        getAllRecords('etl_jobs'),
        getAllRecords('audit_logs')
      ]);

      if (txns.length === 0 && buds.length === 0) {
        const seed = await generateSeedBundle();
        await Promise.all([
          putBatch('transactions', seed.transactions),
          putBatch('budgets', seed.budgets),
          putBatch('etl_jobs', seed.etlJobs),
          putBatch('audit_logs', seed.auditLogs)
        ]);
        txns = seed.transactions;
        buds = seed.budgets;
        jobs = seed.etlJobs;
        audits = seed.auditLogs;
      }

      const elapsed = Number((performance.now() - t0).toFixed(2));
      perfRef.current.lastQueryMs = elapsed;
      if (!active) return;

      setTransactions(txns.sort((a, b) => b.date.localeCompare(a.date)));
      setBudgets(buds);
      setEtlJobs(jobs.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setAuditLogs(audits.sort((a, b) => a.sequence - b.sequence));
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, []);

  const switchRole = useCallback(
    async (nextRole: UserRole) => {
      if (nextRole === role) return;
      setRoleState(nextRole);
      await appendAudit(
        auditLogs,
        nextRole,
        'ROLE_SWITCH',
        'security',
        nextRole,
        `Switched active workspace demo role from ${ROLE_PERMISSIONS[role].label} to ${ROLE_PERMISSIONS[nextRole].label}.`
      );
      notify(`Active role switched to ${ROLE_PERMISSIONS[nextRole].label}`, 'info');
    },
    [role, auditLogs, appendAudit, notify]
  );

  const addTransaction = useCallback(
    async (draft: TransactionDraft) => {
      if (!permissions.canCreateTransaction) {
        notify('Permission denied for current role.', 'error');
        return false;
      }
      const now = new Date().toISOString();
      const fingerprint = await computeTransactionFingerprint(draft);
      const record: TransactionRecord = {
        id: `txn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        ...draft,
        amount: Number(draft.amount.toFixed(2)),
        source: 'manual',
        fingerprint,
        confidence: 1,
        createdAt: now,
        updatedAt: now
      };
      await putRecord('transactions', record);
      setTransactions((prev) => [record, ...prev].sort((a, b) => b.date.localeCompare(a.date)));
      await appendAudit(
        auditLogs,
        role,
        'TXN_CREATE',
        'transaction',
        record.id,
        `Recorded ${record.type} of ₹${record.amount.toFixed(2)} for ${record.merchant} (${record.category}).`
      );
      notify('Transaction added to IndexedDB ledger.', 'success');
      return true;
    },
    [permissions.canCreateTransaction, auditLogs, role, appendAudit, notify]
  );

  const updateTransaction = useCallback(
    async (existing: TransactionRecord, draft: TransactionDraft) => {
      if (!permissions.canEditTransaction) {
        notify('Permission denied for current role.', 'error');
        return false;
      }
      const fingerprint = await computeTransactionFingerprint(draft);
      const updated: TransactionRecord = {
        ...existing,
        ...draft,
        amount: Number(draft.amount.toFixed(2)),
        fingerprint,
        updatedAt: new Date().toISOString()
      };
      await putRecord('transactions', updated);
      setTransactions((prev) =>
        prev.map((t) => (t.id === existing.id ? updated : t)).sort((a, b) => b.date.localeCompare(a.date))
      );
      await appendAudit(
        auditLogs,
        role,
        'TXN_UPDATE',
        'transaction',
        updated.id,
        `Updated ${updated.merchant} (${updated.date}) to ₹${updated.amount.toFixed(2)} [${updated.category}].`
      );
      notify('Transaction updated.', 'success');
      return true;
    },
    [permissions.canEditTransaction, auditLogs, role, appendAudit, notify]
  );

  const deleteTransaction = useCallback(
    async (target: TransactionRecord) => {
      if (!permissions.canDeleteTransaction) {
        notify('Only Owner / Admin role can delete ledger records.', 'error');
        return false;
      }
      await deleteRecord('transactions', target.id);
      setTransactions((prev) => prev.filter((t) => t.id !== target.id));
      await appendAudit(
        auditLogs,
        role,
        'TXN_DELETE',
        'transaction',
        target.id,
        `Deleted ${target.type} record for ${target.merchant} (₹${target.amount.toFixed(2)} on ${target.date}).`
      );
      notify('Transaction removed from ledger.', 'warning');
      return true;
    },
    [permissions.canDeleteTransaction, auditLogs, role, appendAudit, notify]
  );

  const commitEtlBatch = useCallback(
    async (params: {
      records: TransactionRecord[];
      filename: string;
      format: 'csv' | 'json';
      totalRows: number;
      duplicateRows: number;
      errorRows: number;
      durationMs: number;
      throughputRowsPerSec: number;
    }) => {
      if (!permissions.canRunEtl) {
        notify('Current role cannot run ETL imports.', 'error');
        return false;
      }
      const start = performance.now();
      await putBatch('transactions', params.records);

      const job: EtlJobRecord = {
        id: `job_${Date.now().toString(36)}`,
        filename: params.filename,
        format: params.format,
        totalRows: params.totalRows,
        loadedRows: params.records.length,
        duplicateRows: params.duplicateRows,
        errorRows: params.errorRows,
        durationMs: Number((params.durationMs + (performance.now() - start)).toFixed(2)),
        throughputRowsPerSec: params.throughputRowsPerSec,
        status: params.errorRows > 0 && params.records.length === 0 ? 'failed' : params.errorRows > 0 ? 'partial' : 'completed',
        createdAt: new Date().toISOString(),
        executedBy: role
      };

      await putRecord('etl_jobs', job);
      perfRef.current.lastEtlMs = job.durationMs;

      setTransactions((prev) =>
        [...params.records, ...prev].sort((a, b) => b.date.localeCompare(a.date))
      );
      setEtlJobs((prev) => [job, ...prev]);

      await appendAudit(
        auditLogs,
        role,
        'ETL_IMPORT',
        'etl_job',
        job.id,
        `Imported ${params.records.length}/${params.totalRows} rows from ${params.filename} (${params.duplicateRows} dupes, ${params.errorRows} errors, ${job.durationMs}ms).`
      );
      notify(`Loaded ${params.records.length} validated records into IndexedDB.`, 'success');
      return true;
    },
    [permissions.canRunEtl, role, auditLogs, appendAudit, notify]
  );

  const upsertBudget = useCallback(
    async (category: Category, monthlyLimit: number, alertThresholdPct: number) => {
      if (!permissions.canEditBudgets) {
        notify('Current role cannot modify budgets.', 'error');
        return false;
      }
      const existing = budgets.find((b) => b.category === category);
      const record: BudgetLimit = {
        id: existing?.id ?? `bud_${category.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
        category,
        monthlyLimit: Math.max(0, Math.round(monthlyLimit)),
        alertThresholdPct: Math.min(100, Math.max(50, Math.round(alertThresholdPct))),
        updatedAt: new Date().toISOString()
      };
      await putRecord('budgets', record);
      setBudgets((prev) => {
        const idx = prev.findIndex((b) => b.category === category);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = record;
          return copy;
        }
        return [...prev, record];
      });
      await appendAudit(
        auditLogs,
        role,
        'BUDGET_UPDATE',
        'budget',
        record.id,
        `Set monthly budget for ${category} to ₹${record.monthlyLimit.toLocaleString('en-IN')} (alert at ${record.alertThresholdPct}%).`
      );
      notify(`Updated ${category} budget limit.`, 'success');
      return true;
    },
    [permissions.canEditBudgets, budgets, auditLogs, role, appendAudit, notify]
  );

  const runIntegrityCheck = useCallback(
    async (logsOverride?: AuditLogEntry[]) => {
      const result = await verifyAuditChain(logsOverride ?? auditLogs);
      perfRef.current.lastHashVerifyMs = result.durationMs;
      setChainResult(result);
      if (!logsOverride) {
        notify(
          result.valid
            ? `Audit hash chain verified (${result.checkedCount} entries intact in ${result.durationMs}ms).`
            : `Integrity alert: ${result.reason}`,
          result.valid ? 'success' : 'error'
        );
      }
      return result;
    },
    [auditLogs, notify]
  );

  const restoreFromVault = useCallback(
    async (bundle: {
      transactions: TransactionRecord[];
      budgets: BudgetLimit[];
      etlJobs?: EtlJobRecord[];
      auditLogs?: AuditLogEntry[];
    }) => {
      if (!permissions.canRestoreVault) {
        notify('Only Owner / Admin role can restore encrypted backups.', 'error');
        return false;
      }
      await Promise.all([
        clearStore('transactions'),
        clearStore('budgets'),
        clearStore('etl_jobs'),
        clearStore('audit_logs')
      ]);

      const jobs = bundle.etlJobs ?? [];
      const audits = bundle.auditLogs ?? [];

      await Promise.all([
        putBatch('transactions', bundle.transactions),
        putBatch('budgets', bundle.budgets),
        putBatch('etl_jobs', jobs),
        putBatch('audit_logs', audits)
      ]);

      setTransactions([...bundle.transactions].sort((a, b) => b.date.localeCompare(a.date)));
      setBudgets(bundle.budgets);
      setEtlJobs([...jobs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setAuditLogs([...audits].sort((a, b) => a.sequence - b.sequence));
      setChainResult(null);

      await appendAudit(
        audits,
        role,
        'VAULT_RESTORE',
        'security',
        'encrypted_vault',
        `Restored ${bundle.transactions.length} transactions and ${bundle.budgets.length} budgets from AES-256-GCM encrypted backup.`
      );
      notify(`Restored encrypted backup (${bundle.transactions.length} transactions).`, 'success');
      return true;
    },
    [permissions.canRestoreVault, role, appendAudit, notify]
  );

  const recordVaultExportAudit = useCallback(async () => {
    await appendAudit(
      auditLogs,
      role,
      'VAULT_EXPORT',
      'security',
      'aes256_vault',
      `Exported encrypted AES-256-GCM ledger snapshot (${transactions.length} transactions).`
    );
  }, [appendAudit, auditLogs, role, transactions.length]);

  const resetDemoData = useCallback(async () => {
    if (!permissions.canResetDemo) {
      notify('Only Owner / Admin role can reset demo data.', 'error');
      return;
    }
    await Promise.all([
      clearStore('transactions'),
      clearStore('budgets'),
      clearStore('etl_jobs'),
      clearStore('audit_logs')
    ]);
    const seed = await generateSeedBundle();
    await Promise.all([
      putBatch('transactions', seed.transactions),
      putBatch('budgets', seed.budgets),
      putBatch('etl_jobs', seed.etlJobs),
      putBatch('audit_logs', seed.auditLogs)
    ]);
    setTransactions(seed.transactions);
    setBudgets(seed.budgets);
    setEtlJobs(seed.etlJobs);
    setAuditLogs(seed.auditLogs);
    setChainResult(null);
    notify('Workspace reset to fresh 6-month synthetic demo dataset.', 'info');
  }, [permissions.canResetDemo, notify]);

  const existingFingerprints = useMemo(
    () => new Set(transactions.map((t) => t.fingerprint)),
    [transactions]
  );

  const performanceSnapshot: PerformanceSnapshot = useMemo(() => {
    const payloadBytes = new Blob([
      JSON.stringify({ transactions, budgets, etlJobs, auditLogs })
    ]).size;
    return {
      lastQueryMs: perfRef.current.lastQueryMs,
      lastEtlMs: perfRef.current.lastEtlMs || etlJobs[0]?.durationMs || 0,
      lastHashVerifyMs: chainResult?.durationMs ?? perfRef.current.lastHashVerifyMs,
      dbBackend: getDatabaseBackendName(),
      recordCount: transactions.length,
      auditCount: auditLogs.length,
      estimatedStorageBytes: payloadBytes
    };
  }, [transactions, budgets, etlJobs, auditLogs, chainResult]);

  return {
    loading,
    transactions,
    budgets,
    etlJobs,
    auditLogs,
    role,
    permissions,
    chainResult,
    toasts,
    existingFingerprints,
    performanceSnapshot,
    notify,
    dismissToast,
    switchRole,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    commitEtlBatch,
    upsertBudget,
    runIntegrityCheck,
    restoreFromVault,
    recordVaultExportAudit,
    resetDemoData
  };
}
