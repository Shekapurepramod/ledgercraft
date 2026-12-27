import { describe, expect, it } from 'vitest';
import {
  createAuditEntry,
  decryptVault,
  encryptVault,
  exportTransactionsToCsv,
  ROLE_PERMISSIONS,
  sanitizeCsvCell,
  verifyAuditChain
} from '../engine/security';
import type { TransactionRecord } from '../types/domain';

describe('Security, Cryptography & RBAC Engine', () => {
  it('builds a valid SHA-256 hash-chained audit trail and detects payload tampering', async () => {
    const e1 = await createAuditEntry({
      previous: null,
      actorRole: 'admin',
      action: 'DB_SEED',
      entityType: 'system',
      entityId: 'seed',
      summary: 'Seeded ledger'
    });
    const e2 = await createAuditEntry({
      previous: e1,
      actorRole: 'accountant',
      action: 'TXN_CREATE',
      entityType: 'transaction',
      entityId: 'txn_1',
      summary: 'Created invoice'
    });
    const e3 = await createAuditEntry({
      previous: e2,
      actorRole: 'admin',
      action: 'ETL_IMPORT',
      entityType: 'etl_job',
      entityId: 'job_1',
      summary: 'Imported 10 rows'
    });

    const ok = await verifyAuditChain([e1, e2, e3]);
    expect(ok.valid).toBe(true);
    expect(ok.checkedCount).toBe(3);

    // Mutate middle entry summary
    const tampered = [e1, { ...e2, summary: 'Tampered amount' }, e3];
    const fail = await verifyAuditChain(tampered);
    expect(fail.valid).toBe(false);
    expect(fail.brokenAtSequence).toBe(2);

    // Sequence gap check
    const gap = await verifyAuditChain([e1, e3]);
    expect(gap.valid).toBe(false);
    expect(gap.brokenAtSequence).toBe(3);
  });

  it('neutralizes CSV formula injection payloads (CWE-1236)', () => {
    expect(sanitizeCsvCell('=CMD|"/c calc"!A0')).toBe('"\'=CMD|""/c calc""!A0"');
    expect(sanitizeCsvCell('+SUM(A1:A5)')).toBe("'+SUM(A1:A5)");
    expect(sanitizeCsvCell('@HYPERLINK("http://evil")')).toBe('"\'@HYPERLINK(""http://evil"")"');
    expect(sanitizeCsvCell('Normal, Merchant')).toBe('"Normal, Merchant"');

    const txn: TransactionRecord = {
      id: 't1',
      date: '2026-12-26',
      merchant: '=1+1',
      description: 'Test',
      amount: 100,
      type: 'expense',
      category: 'Other',
      channel: 'UPI',
      gstEligible: false,
      gstRate: 0,
      source: 'manual',
      fingerprint: 'abc123',
      createdAt: '2026-12-26T00:00:00Z',
      updatedAt: '2026-12-26T00:00:00Z'
    };
    const csv = exportTransactionsToCsv([txn]);
    expect(csv).toContain("'=1+1");
  });

  it('encrypts and decrypts the ledger vault with AES-256-GCM and rejects wrong passphrases', async () => {
    const payload = {
      schemaVersion: 1 as const,
      exportedAt: '2026-12-26T10:00:00Z',
      transactions: [],
      budgets: [],
      etlJobs: [],
      auditLogs: []
    };
    const envelope = await encryptVault(payload, 'StrongPass#2026');
    expect(envelope.cipher).toBe('AES-256-GCM');
    expect(envelope.kdf).toBe('PBKDF2-SHA256');

    const restored = await decryptVault(envelope, 'StrongPass#2026');
    expect(restored.schemaVersion).toBe(1);
    expect(restored.exportedAt).toBe(payload.exportedAt);

    await expect(decryptVault(envelope, 'WrongPassphrase')).rejects.toThrow(/Invalid passphrase/i);
    await expect(encryptVault(payload, '123')).rejects.toThrow(/at least 6 characters/i);
  });

  it('enforces strict least-privilege RBAC capabilities', () => {
    expect(ROLE_PERMISSIONS.admin.canDeleteTransaction).toBe(true);
    expect(ROLE_PERMISSIONS.accountant.canRunEtl).toBe(true);
    expect(ROLE_PERMISSIONS.accountant.canDeleteTransaction).toBe(false);
    expect(ROLE_PERMISSIONS.auditor.canCreateTransaction).toBe(false);
    expect(ROLE_PERMISSIONS.auditor.canExportData).toBe(true);
  });
});
