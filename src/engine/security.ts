import type {
  AuditAction,
  AuditLogEntry,
  BudgetLimit,
  EtlJobRecord,
  RolePermissions,
  TransactionRecord,
  UserRole
} from '../types/domain';

export const GENESIS_HASH = '0'.repeat(64);

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  admin: {
    role: 'admin',
    label: 'Owner / Admin',
    description: 'Full access to ledger CRUD, ETL ingestion, budgets, encrypted vault, and resets.',
    canCreateTransaction: true,
    canEditTransaction: true,
    canDeleteTransaction: true,
    canRunEtl: true,
    canEditBudgets: true,
    canExportData: true,
    canEncryptVault: true,
    canRestoreVault: true,
    canResetDemo: true
  },
  accountant: {
    role: 'accountant',
    label: 'Accountant',
    description: 'Can record transactions, run ETL imports, edit budgets, and export reports.',
    canCreateTransaction: true,
    canEditTransaction: true,
    canDeleteTransaction: false,
    canRunEtl: true,
    canEditBudgets: true,
    canExportData: true,
    canEncryptVault: true,
    canRestoreVault: false,
    canResetDemo: false
  },
  auditor: {
    role: 'auditor',
    label: 'External Auditor',
    description: 'Read-only inspection of ledger, anomalies, audit hash chain, and safe exports.',
    canCreateTransaction: false,
    canEditTransaction: false,
    canDeleteTransaction: false,
    canRunEtl: false,
    canEditBudgets: false,
    canExportData: true,
    canEncryptVault: false,
    canRestoreVault: false,
    canResetDemo: false
  }
};

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return toHex(digest);
}

export async function computeTransactionFingerprint(params: {
  date: string;
  merchant: string;
  amount: number;
  type: string;
  channel: string;
}): Promise<string> {
  const canonical = [
    params.date.trim(),
    params.merchant.trim().toLowerCase().replace(/\s+/g, ' '),
    params.amount.toFixed(2),
    params.type.trim().toLowerCase(),
    params.channel.trim().toUpperCase()
  ].join('|');
  const full = await sha256Hex(canonical);
  return full.slice(0, 24);
}

export async function computeAuditHash(entry: Omit<AuditLogEntry, 'hash'>): Promise<string> {
  const payload = [
    entry.sequence,
    entry.timestamp,
    entry.actorRole,
    entry.action,
    entry.entityType,
    entry.entityId,
    entry.summary,
    entry.prevHash
  ].join('||');
  return sha256Hex(payload);
}

export async function createAuditEntry(params: {
  previous: AuditLogEntry | null;
  actorRole: UserRole;
  action: AuditAction;
  entityType: AuditLogEntry['entityType'];
  entityId: string;
  summary: string;
  timestamp?: string;
}): Promise<AuditLogEntry> {
  const sequence = params.previous ? params.previous.sequence + 1 : 1;
  const prevHash = params.previous ? params.previous.hash : GENESIS_HASH;
  const base: Omit<AuditLogEntry, 'hash'> = {
    id: `aud_${sequence}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    sequence,
    timestamp: params.timestamp ?? new Date().toISOString(),
    actorRole: params.actorRole,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    summary: params.summary,
    prevHash
  };
  const hash = await computeAuditHash(base);
  return { ...base, hash };
}

export interface ChainVerificationResult {
  valid: boolean;
  checkedCount: number;
  brokenAtSequence: number | null;
  reason: string | null;
  durationMs: number;
}

export async function verifyAuditChain(entries: AuditLogEntry[]): Promise<ChainVerificationResult> {
  const start = performance.now();
  const sorted = [...entries].sort((a, b) => a.sequence - b.sequence);
  let expectedPrev = GENESIS_HASH;

  for (let i = 0; i < sorted.length; i += 1) {
    const entry = sorted[i];
    if (entry.sequence !== i + 1) {
      return {
        valid: false,
        checkedCount: i + 1,
        brokenAtSequence: entry.sequence,
        reason: `Sequence gap detected: expected #${i + 1}, found #${entry.sequence}.`,
        durationMs: Number((performance.now() - start).toFixed(2))
      };
    }
    if (entry.prevHash !== expectedPrev) {
      return {
        valid: false,
        checkedCount: i + 1,
        brokenAtSequence: entry.sequence,
        reason: `Previous hash mismatch at entry #${entry.sequence}. Chain link broken.`,
        durationMs: Number((performance.now() - start).toFixed(2))
      };
    }
    const { hash, ...rest } = entry;
    const recomputed = await computeAuditHash(rest);
    if (recomputed !== hash) {
      return {
        valid: false,
        checkedCount: i + 1,
        brokenAtSequence: entry.sequence,
        reason: `Payload digest mismatch at entry #${entry.sequence}. Entry may have been tampered with.`,
        durationMs: Number((performance.now() - start).toFixed(2))
      };
    }
    expectedPrev = hash;
  }

  return {
    valid: true,
    checkedCount: sorted.length,
    brokenAtSequence: null,
    reason: null,
    durationMs: Number((performance.now() - start).toFixed(2))
  };
}

/**
 * Neutralizes CSV formula injection (CWE-1236) when exporting to spreadsheet software.
 */
export function sanitizeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const trimmed = raw.replace(/\r?\n/g, ' ');
  const dangerous = /^[=+\-@\t\r]/.test(trimmed);
  const safe = dangerous ? `'${trimmed}` : trimmed;
  if (/[",]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportTransactionsToCsv(transactions: TransactionRecord[]): string {
  const headers = [
    'Date',
    'Merchant',
    'Description',
    'Type',
    'Category',
    'Channel',
    'Amount_INR',
    'GST_Eligible',
    'GST_Rate_Pct',
    'Source',
    'Fingerprint'
  ];
  const rows = transactions.map((t) =>
    [
      t.date,
      t.merchant,
      t.description,
      t.type,
      t.category,
      t.channel,
      t.amount.toFixed(2),
      t.gstEligible ? 'Yes' : 'No',
      t.gstRate,
      t.source,
      t.fingerprint
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export interface VaultPayload {
  schemaVersion: 1;
  exportedAt: string;
  transactions: TransactionRecord[];
  budgets: BudgetLimit[];
  etlJobs: EtlJobRecord[];
  auditLogs: AuditLogEntry[];
}

export interface EncryptedVaultEnvelope {
  app: 'LedgerCraft';
  cipher: 'AES-256-GCM';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
  exportedAt: string;
}

async function deriveAesKey(passphrase: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const baseKey = await globalThis.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return globalThis.crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptVault(
  payload: VaultPayload,
  passphrase: string
): Promise<EncryptedVaultEnvelope> {
  if (passphrase.trim().length < 6) {
    throw new Error('Passphrase must be at least 6 characters.');
  }
  const iterations = 120_000;
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt, iterations);
  const encoded = new TextEncoder().encode(JSON.stringify(payload));
  const encrypted = await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);

  return {
    app: 'LedgerCraft',
    cipher: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations,
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(encrypted)),
    exportedAt: payload.exportedAt
  };
}

export async function decryptVault(
  envelope: EncryptedVaultEnvelope,
  passphrase: string
): Promise<VaultPayload> {
  if (envelope.app !== 'LedgerCraft' || envelope.cipher !== 'AES-256-GCM') {
    throw new Error('Unrecognized vault archive format.');
  }
  const salt = fromBase64(envelope.salt);
  const iv = fromBase64(envelope.iv);
  const ciphertext = fromBase64(envelope.ciphertext);
  const key = await deriveAesKey(passphrase, salt, envelope.iterations);

  let decrypted: ArrayBuffer;
  try {
    decrypted = await globalThis.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      ciphertext as BufferSource
    );
  } catch {
    throw new Error('Invalid passphrase or corrupted encrypted backup.');
  }

  const parsed = JSON.parse(new TextDecoder().decode(decrypted)) as VaultPayload;
  if (!Array.isArray(parsed.transactions) || !Array.isArray(parsed.budgets)) {
    throw new Error('Decrypted payload is missing required ledger collections.');
  }
  return parsed;
}
