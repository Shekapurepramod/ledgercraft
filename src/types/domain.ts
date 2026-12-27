export type TransactionType = 'income' | 'expense';

export type PaymentChannel = 'UPI' | 'NEFT' | 'IMPS' | 'CARD' | 'CASH' | 'BANK';

export type Category =
  | 'Revenue'
  | 'Salary'
  | 'Cloud & SaaS'
  | 'Utilities'
  | 'Food & Dining'
  | 'Travel & Fuel'
  | 'Office & Supplies'
  | 'Marketing'
  | 'Rent'
  | 'Healthcare'
  | 'Subscriptions'
  | 'Taxes & GST'
  | 'Other';

export type UserRole = 'admin' | 'accountant' | 'auditor';

export interface RolePermissions {
  role: UserRole;
  label: string;
  description: string;
  canCreateTransaction: boolean;
  canEditTransaction: boolean;
  canDeleteTransaction: boolean;
  canRunEtl: boolean;
  canEditBudgets: boolean;
  canExportData: boolean;
  canEncryptVault: boolean;
  canRestoreVault: boolean;
  canResetDemo: boolean;
}

export interface TransactionRecord {
  id: string;
  date: string; // YYYY-MM-DD
  merchant: string;
  description: string;
  amount: number; // Positive number in INR
  type: TransactionType;
  category: Category;
  channel: PaymentChannel;
  gstEligible: boolean;
  gstRate: number; // 0, 5, 12, 18, 28
  source: string; // 'manual' | 'seed' | filename
  fingerprint: string; // SHA-256 deduplication key
  confidence?: number; // Auto-categorization confidence 0-1
  createdAt: string;
  updatedAt: string;
}

export interface BudgetLimit {
  id: string;
  category: Category;
  monthlyLimit: number;
  alertThresholdPct: number; // e.g. 80
  updatedAt: string;
}

export interface EtlJobRecord {
  id: string;
  filename: string;
  format: 'csv' | 'json';
  totalRows: number;
  loadedRows: number;
  duplicateRows: number;
  errorRows: number;
  durationMs: number;
  throughputRowsPerSec: number;
  status: 'completed' | 'partial' | 'failed';
  createdAt: string;
  executedBy: UserRole;
}

export type AuditAction =
  | 'TXN_CREATE'
  | 'TXN_UPDATE'
  | 'TXN_DELETE'
  | 'ETL_IMPORT'
  | 'BUDGET_UPDATE'
  | 'VAULT_EXPORT'
  | 'VAULT_RESTORE'
  | 'ROLE_SWITCH'
  | 'DB_SEED'
  | 'DB_RESET'
  | 'INTEGRITY_CHECK';

export interface AuditLogEntry {
  id: string;
  sequence: number;
  timestamp: string;
  actorRole: UserRole;
  action: AuditAction;
  entityType: 'transaction' | 'budget' | 'etl_job' | 'security' | 'system';
  entityId: string;
  summary: string;
  prevHash: string;
  hash: string;
}

export interface ColumnMapping {
  date: string;
  merchant: string;
  description: string;
  amount: string;
  type: string; // optional column; inferred from sign if empty
  channel: string;
  category: string;
  gstEligible: string;
}

export interface RawTableRow {
  rowIndex: number;
  values: Record<string, string>;
}

export interface EtlValidationIssue {
  rowIndex: number;
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface EtlStagedRow {
  rowIndex: number;
  raw: Record<string, string>;
  status: 'valid' | 'duplicate' | 'error';
  issues: EtlValidationIssue[];
  record?: TransactionRecord;
}

export interface EtlPreviewResult {
  staged: EtlStagedRow[];
  validCount: number;
  duplicateCount: number;
  errorCount: number;
  warningCount: number;
  durationMs: number;
  throughputRowsPerSec: number;
}

export interface AnomalyAlert {
  transaction: TransactionRecord;
  categoryMean: number;
  categoryStdDev: number;
  zScore: number;
  reason: string;
  severity: 'high' | 'medium';
}

export interface RecurringSeries {
  merchantKey: string;
  displayMerchant: string;
  category: Category;
  channel: PaymentChannel;
  occurrences: number;
  averageAmount: number;
  avgIntervalDays: number;
  lastDate: string;
  nextExpectedDate: string;
}

export interface MonthlyCashflowPoint {
  month: string; // YYYY-MM
  label: string; // e.g., Jul 2026
  income: number;
  expense: number;
  net: number;
}

export interface ForecastPoint {
  month: string;
  label: string;
  projectedIncome: number;
  projectedExpense: number;
  projectedNet: number;
  projectedBalance: number;
  isForecast: boolean;
}

export interface CategorySummary {
  category: Category;
  total: number;
  count: number;
  sharePct: number;
}

export interface PerformanceSnapshot {
  lastQueryMs: number;
  lastEtlMs: number;
  lastHashVerifyMs: number;
  dbBackend: 'IndexedDB' | 'In-Memory';
  recordCount: number;
  auditCount: number;
  estimatedStorageBytes: number;
}

export type AppRoute =
  | 'overview'
  | 'transactions'
  | 'etl'
  | 'budgets'
  | 'security'
  | 'docs';
