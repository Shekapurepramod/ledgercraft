import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Download,
  KeyRound,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Upload
} from 'lucide-react';
import { TiltCard } from './motion/TiltCard';
import {
  decryptVault,
  encryptVault,
  ROLE_PERMISSIONS,
  type ChainVerificationResult,
  type EncryptedVaultEnvelope
} from '../engine/security';
import type {
  AuditLogEntry,
  BudgetLimit,
  EtlJobRecord,
  PerformanceSnapshot,
  RolePermissions,
  TransactionRecord,
  UserRole
} from '../types/domain';

interface SecurityAuditViewProps {
  role: UserRole;
  permissions: RolePermissions;
  transactions: TransactionRecord[];
  budgets: BudgetLimit[];
  etlJobs: EtlJobRecord[];
  auditLogs: AuditLogEntry[];
  chainResult: ChainVerificationResult | null;
  perf: PerformanceSnapshot;
  onVerifyChain: (override?: AuditLogEntry[]) => Promise<ChainVerificationResult>;
  onVaultRestore: (bundle: {
    transactions: TransactionRecord[];
    budgets: BudgetLimit[];
    etlJobs?: EtlJobRecord[];
    auditLogs?: AuditLogEntry[];
  }) => Promise<boolean>;
  onVaultExportAudit: () => Promise<void>;
  onResetDemo: () => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

const ROLES: UserRole[] = ['admin', 'accountant', 'auditor'];

const PERMISSION_ROWS: Array<{ label: string; key: keyof RolePermissions }> = [
  { label: 'Create transactions', key: 'canCreateTransaction' },
  { label: 'Edit transactions', key: 'canEditTransaction' },
  { label: 'Delete transactions', key: 'canDeleteTransaction' },
  { label: 'Run ETL batch imports', key: 'canRunEtl' },
  { label: 'Edit budget limits', key: 'canEditBudgets' },
  { label: 'Export CSV / JSON safely', key: 'canExportData' },
  { label: 'Create AES-256-GCM encrypted backup', key: 'canEncryptVault' },
  { label: 'Restore encrypted backup', key: 'canRestoreVault' },
  { label: 'Reset demo dataset', key: 'canResetDemo' }
];

export function SecurityAuditView({
  role,
  permissions,
  transactions,
  budgets,
  etlJobs,
  auditLogs,
  chainResult,
  perf,
  onVerifyChain,
  onVaultRestore,
  onVaultExportAudit,
  onResetDemo,
  onNotify
}: SecurityAuditViewProps) {
  const restoreInputRef = useRef<HTMLInputElement>(null);
  const [passphrase, setPassphrase] = useState('');
  const [busy, setBusy] = useState(false);

  const handleVerifyIntegrity = async () => {
    await onVerifyChain();
  };

  const handleSimulateTamper = async () => {
    if (auditLogs.length === 0) return;
    const cloned = auditLogs.map((entry, idx) =>
      idx === auditLogs.length - 1
        ? { ...entry, summary: `${entry.summary} [SIMULATED UNAUTHORIZED EDIT]` }
        : entry
    );
    const res = await onVerifyChain(cloned);
    onNotify(
      res.valid
        ? 'Unexpected: tamper check passed.'
        : `Tamper simulation caught! ${res.reason} (Original DB remains untouched.)`,
      'warning'
    );
  };

  const handleExportVault = async () => {
    if (passphrase.trim().length < 6) {
      onNotify('Enter a passphrase of at least 6 characters to encrypt the vault.', 'warning');
      return;
    }
    setBusy(true);
    try {
      const envelope = await encryptVault(
        {
          schemaVersion: 1,
          exportedAt: new Date().toISOString(),
          transactions,
          budgets,
          etlJobs,
          auditLogs
        },
        passphrase
      );
      const blob = new Blob([JSON.stringify(envelope, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ledgercraft_vault_${new Date().toISOString().slice(0, 10)}.enc.json`;
      a.click();
      URL.revokeObjectURL(url);
      await onVaultExportAudit();
      onNotify('Encrypted AES-256-GCM vault backup downloaded.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Encryption failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreFile = async (file: File | undefined) => {
    if (!file) return;
    if (passphrase.trim().length < 6) {
      onNotify('Enter the backup passphrase before selecting the vault file.', 'warning');
      return;
    }
    setBusy(true);
    try {
      const text = await file.text();
      const envelope = JSON.parse(text) as EncryptedVaultEnvelope;
      const decrypted = await decryptVault(envelope, passphrase);
      await onVaultRestore(decrypted);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to decrypt backup.', 'error');
    } finally {
      setBusy(false);
      if (restoreInputRef.current) restoreInputRef.current.value = '';
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Security, RBAC &amp; Audit Trail</h1>
          <p className="page-subtitle">
            Client-side Web Crypto SHA-256 hash chaining, AES-256-GCM vault backups, RBAC enforcement, and live diagnostics.
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!permissions.canResetDemo}
            onClick={() => void onResetDemo()}
          >
            <RotateCcw size={15} />
            Reset Demo Data
          </button>
          <button
            id="btn-verify-chain"
            type="button"
            className="btn btn-primary"
            onClick={() => void handleVerifyIntegrity()}
          >
            <ShieldCheck size={15} />
            Verify Hash Chain
          </button>
        </div>
      </div>

      {/* Diagnostics Strip */}
      <section className="grid-kpi" aria-label="Performance and storage diagnostics">
        <TiltCard>
          <div className="kpi-card">
            <div className="kpi-top">
              <span>Storage Backend</span>
              <Cpu size={15} color="#0f766e" />
            </div>
            <div className="kpi-value" style={{ fontSize: 22 }}>{perf.dbBackend}</div>
            <div className="kpi-meta">{(perf.estimatedStorageBytes / 1024).toFixed(1)} KB payload</div>
          </div>
        </TiltCard>
        <TiltCard>
          <div className="kpi-card">
            <div className="kpi-top"><span>Initial DB Query</span></div>
            <div className="kpi-value mono" style={{ fontSize: 22 }}>{perf.lastQueryMs}ms</div>
            <div className="kpi-meta">{perf.recordCount} ledger documents</div>
          </div>
        </TiltCard>
        <TiltCard>
          <div className="kpi-card">
            <div className="kpi-top"><span>Last ETL Latency</span></div>
            <div className="kpi-value mono" style={{ fontSize: 22 }}>{perf.lastEtlMs}ms</div>
            <div className="kpi-meta">{etlJobs.length} job(s) logged</div>
          </div>
        </TiltCard>
        <TiltCard>
          <div className="kpi-card">
            <div className="kpi-top"><span>SHA-256 Verify Time</span></div>
            <div className="kpi-value mono" style={{ fontSize: 22 }}>
              {perf.lastHashVerifyMs ? `${perf.lastHashVerifyMs}ms` : '—'}
            </div>
            <div className="kpi-meta">{perf.auditCount} chained audit blocks</div>
          </div>
        </TiltCard>
      </section>

      {chainResult && (
        <div
          className={`callout ${chainResult.valid ? 'success' : 'danger'}`}
          style={{ marginBottom: 20 }}
          role="status"
        >
          {chainResult.valid ? (
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          ) : (
            <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          )}
          <div>
            <strong>
              {chainResult.valid
                ? `Audit Chain Verified (${chainResult.checkedCount} blocks intact)`
                : `Integrity Failure at Sequence #${chainResult.brokenAtSequence}`}
            </strong>
            <div style={{ fontSize: 12.5, marginTop: 2 }}>
              {chainResult.valid
                ? `Every previous-hash pointer and SHA-256 payload digest validated in ${chainResult.durationMs}ms.`
                : chainResult.reason}
            </div>
          </div>
        </div>
      )}

      {/* Vault & RBAC Grid */}
      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <KeyRound size={16} color="#0f766e" />
                AES-256-GCM Encrypted Backup Vault
              </h2>
              <p className="card-caption">
                Uses PBKDF2-SHA256 (120,000 iterations) + Web Crypto AES-256-GCM with random salt &amp; IV.
              </p>
            </div>
          </div>

          <div className="field" style={{ marginBottom: 14 }}>
            <label htmlFor="vault-passphrase">Encryption Passphrase (min. 6 characters)</label>
            <input
              id="vault-passphrase"
              type="password"
              className="input"
              placeholder="Enter passphrase (never stored or transmitted)"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!permissions.canEncryptVault || busy}
              onClick={() => void handleExportVault()}
            >
              <Download size={15} />
              Export Encrypted Vault
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={!permissions.canRestoreVault || busy}
              onClick={() => restoreInputRef.current?.click()}
            >
              <Upload size={15} />
              Restore from Vault
            </button>
            <input
              ref={restoreInputRef}
              type="file"
              accept=".json"
              className="sr-only"
              onChange={(e) => void handleRestoreFile(e.target.files?.[0])}
            />
          </div>
          <p style={{ fontSize: 12, color: 'var(--ink-tertiary)', marginTop: 10 }}>
            Also enforced app-wide: Content Security Policy (CSP), zero <code>dangerouslySetInnerHTML</code>, and CWE-1236 CSV formula-injection neutralization on exports.
          </p>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">RBAC Permission Matrix</h2>
              <p className="card-caption">
                Active demo role: <strong>{permissions.label}</strong>
              </p>
            </div>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Capability</th>
                  {ROLES.map((r) => (
                    <th key={r} style={{ textAlign: 'center' }}>
                      {r === role ? <span className="badge badge-brand">{r}</span> : r}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PERMISSION_ROWS.map((row) => (
                  <tr key={row.key}>
                    <td style={{ fontSize: 12.5 }}>{row.label}</td>
                    {ROLES.map((r) => {
                      const allowed = Boolean(ROLE_PERMISSIONS[r][row.key]);
                      return (
                        <td key={r} style={{ textAlign: 'center', fontWeight: 600 }}>
                          {allowed ? (
                            <span style={{ color: 'var(--success)' }}>✓</span>
                          ) : (
                            <span style={{ color: 'var(--ink-muted)' }}>—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Audit Log Chain */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Tamper-Evident SHA-256 Audit Chain</h2>
            <p className="card-caption">
              Each entry cryptographically hashes its payload together with the previous entry&apos;s SHA-256 digest.
            </p>
          </div>
          <button
            id="btn-simulate-tamper"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => void handleSimulateTamper()}
          >
            <ShieldAlert size={14} />
            Simulate Tamper Check
          </button>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Timestamp</th>
                <th>Role</th>
                <th>Action</th>
                <th>Summary</th>
                <th>Prev → Hash (SHA-256)</th>
              </tr>
            </thead>
            <tbody>
              {[...auditLogs].reverse().slice(0, 20).map((entry) => (
                <tr key={entry.id}>
                  <td className="mono">{entry.sequence}</td>
                  <td className="mono" style={{ fontSize: 11.5, whiteSpace: 'nowrap' }}>
                    {entry.timestamp.slice(0, 19).replace('T', ' ')}
                  </td>
                  <td>
                    <span className="badge badge-neutral">{entry.actorRole}</span>
                  </td>
                  <td className="mono" style={{ fontSize: 11.5 }}>{entry.action}</td>
                  <td style={{ fontSize: 12.5, maxWidth: 360 }}>{entry.summary}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <span className="hash-chip">{entry.prevHash.slice(0, 8)}</span>
                    <span style={{ color: 'var(--ink-muted)', margin: '0 4px' }}>→</span>
                    <span className="hash-chip" style={{ color: 'var(--brand-ink)' }}>
                      {entry.hash.slice(0, 10)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
