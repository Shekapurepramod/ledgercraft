import type {
  AuditLogEntry,
  BudgetLimit,
  Category,
  EtlJobRecord,
  PaymentChannel,
  TransactionRecord,
  TransactionType
} from '../types/domain';
import { computeTransactionFingerprint, createAuditEntry } from '../engine/security';

interface RawSeed {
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

const MONTHS = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'];

function buildSeedRows(): RawSeed[] {
  const rows: RawSeed[] = [];

  MONTHS.forEach((ym, idx) => {
    // Monthly Revenue
    rows.push(
      {
        date: `${ym}-03`,
        merchant: 'Sahyadri SoftTech Client',
        description: `Monthly product retainer (${ym})`,
        amount: 145000 + idx * 4500,
        type: 'income',
        category: 'Revenue',
        channel: 'NEFT',
        gstEligible: true,
        gstRate: 18
      },
      {
        date: `${ym}-18`,
        merchant: 'Western Ghats Retail Co',
        description: `Analytics dashboard consulting milestone`,
        amount: 58000 + (idx % 2 === 0 ? 12000 : 0),
        type: 'income',
        category: 'Revenue',
        channel: 'IMPS',
        gstEligible: true,
        gstRate: 18
      }
    );

    // Core recurring operating costs
    rows.push(
      {
        date: `${ym}-02`,
        merchant: 'Awfis Coworking Pune',
        description: '4-seat studio desk lease',
        amount: 32000,
        type: 'expense',
        category: 'Rent',
        channel: 'NEFT',
        gstEligible: true,
        gstRate: 18
      },
      {
        date: `${ym}-05`,
        merchant: 'Aarav Kulkarni (Payroll)',
        description: 'Frontend engineering contractor payout',
        amount: 46000,
        type: 'expense',
        category: 'Salary',
        channel: 'NEFT',
        gstEligible: false,
        gstRate: 0
      },
      {
        date: `${ym}-07`,
        merchant: 'AWS India Cloud Services',
        description: 'Production EC2, RDS & S3 usage',
        amount: 9400 + idx * 280 + (idx === 5 ? 19800 : 0), // Intentional Dec anomaly spike
        type: 'expense',
        category: 'Cloud & SaaS',
        channel: 'CARD',
        gstEligible: true,
        gstRate: 18
      },
      {
        date: `${ym}-09`,
        merchant: 'Google Workspace India',
        description: 'Business email & Drive suite',
        amount: 2890,
        type: 'expense',
        category: 'Cloud & SaaS',
        channel: 'CARD',
        gstEligible: true,
        gstRate: 18
      },
      {
        date: `${ym}-11`,
        merchant: 'Airtel Fiber Broadband',
        description: 'Office 300 Mbps static IP plan',
        amount: 1768.82,
        type: 'expense',
        category: 'Utilities',
        channel: 'UPI',
        gstEligible: true,
        gstRate: 18
      },
      {
        date: `${ym}-13`,
        merchant: 'MSEDCL Electricity Pune',
        description: 'Monthly office power utility bill',
        amount: 3950 + (idx % 3) * 240,
        type: 'expense',
        category: 'Utilities',
        channel: 'UPI',
        gstEligible: false,
        gstRate: 0
      },
      {
        date: `${ym}-15`,
        merchant: 'Notion Labs Inc',
        description: 'Team wiki & sprint workspace',
        amount: 1620,
        type: 'expense',
        category: 'Subscriptions',
        channel: 'CARD',
        gstEligible: true,
        gstRate: 18
      },
      {
        date: `${ym}-16`,
        merchant: 'Zomato Corporate Dining',
        description: 'Team sprint lunch order',
        amount: 1120 + (idx % 2) * 190,
        type: 'expense',
        category: 'Food & Dining',
        channel: 'UPI',
        gstEligible: false,
        gstRate: 5
      },
      {
        date: `${ym}-19`,
        merchant: 'Blue Tokai Coffee',
        description: 'Client review coffee meeting',
        amount: 640 + (idx === 4 ? 190 : 0),
        type: 'expense',
        category: 'Food & Dining',
        channel: 'UPI',
        gstEligible: false,
        gstRate: 5
      },
      {
        date: `${ym}-21`,
        merchant: 'HPCL Fuel Station Baner',
        description: 'Field visit fuel refill',
        amount: 2450 + (idx === 5 ? 120 : 0),
        type: 'expense',
        category: 'Travel & Fuel',
        channel: 'UPI',
        gstEligible: false,
        gstRate: 0
      },
      {
        date: `${ym}-24`,
        merchant: 'Meta Ads Manager',
        description: 'Lead-gen awareness campaign',
        amount: 6500 + (idx === 3 ? 18500 : idx * 350), // Intentional Oct anomaly spike
        type: 'expense',
        category: 'Marketing',
        channel: 'CARD',
        gstEligible: true,
        gstRate: 18
      }
    );

    if (idx % 2 === 1) {
      rows.push({
        date: `${ym}-20`,
        merchant: 'GST Challan Portal',
        description: 'Bi-monthly GST output settlement',
        amount: 12800 + idx * 450,
        type: 'expense',
        category: 'Taxes & GST',
        channel: 'BANK',
        gstEligible: false,
        gstRate: 0
      });
    }

    if (idx === 1 || idx === 4 || idx === 5) {
      rows.push({
        date: `${ym}-22`,
        merchant: 'Staples Office Mart',
        description: 'Stationery, monitors & ergonomic accessories',
        amount: idx === 5 ? 8400 : 2850,
        type: 'expense',
        category: 'Office & Supplies',
        channel: 'CARD',
        gstEligible: true,
        gstRate: 18
      });
    }
  });

  // Extra December transactions for richer current-month view
  rows.push(
    {
      date: '2026-12-10',
      merchant: 'Apollo Pharmacy Kothrud',
      description: 'First-aid kit & health supplies',
      amount: 920,
      type: 'expense',
      category: 'Healthcare',
      channel: 'UPI',
      gstEligible: false,
      gstRate: 0
    },
    {
      date: '2026-12-14',
      merchant: 'IndiGo Airlines',
      description: 'PNQ-HYD customer onboarding trip',
      amount: 7420,
      type: 'expense',
      category: 'Travel & Fuel',
      channel: 'CARD',
      gstEligible: true,
      gstRate: 12
    },
    {
      date: '2026-12-23',
      merchant: 'Swiggy Instamart',
      description: 'Office pantry snacks & supplies',
      amount: 1480,
      type: 'expense',
      category: 'Food & Dining',
      channel: 'UPI',
      gstEligible: false,
      gstRate: 5
    }
  );

  return rows;
}

export async function generateSeedBundle(): Promise<{
  transactions: TransactionRecord[];
  budgets: BudgetLimit[];
  etlJobs: EtlJobRecord[];
  auditLogs: AuditLogEntry[];
}> {
  const now = new Date().toISOString();
  const rawRows = buildSeedRows();

  const transactions: TransactionRecord[] = await Promise.all(
    rawRows.map(async (r, i) => {
      const fingerprint = await computeTransactionFingerprint({
        date: r.date,
        merchant: r.merchant,
        amount: r.amount,
        type: r.type,
        channel: r.channel
      });
      return {
        id: `seed_${String(i + 1).padStart(3, '0')}`,
        ...r,
        source: 'seed',
        fingerprint,
        confidence: 1,
        createdAt: `${r.date}T09:00:00.000Z`,
        updatedAt: `${r.date}T09:00:00.000Z`
      };
    })
  );

  const budgets: BudgetLimit[] = [
    { id: 'bud_cloud', category: 'Cloud & SaaS', monthlyLimit: 25000, alertThresholdPct: 80, updatedAt: now },
    { id: 'bud_marketing', category: 'Marketing', monthlyLimit: 12000, alertThresholdPct: 75, updatedAt: now },
    { id: 'bud_food', category: 'Food & Dining', monthlyLimit: 5000, alertThresholdPct: 80, updatedAt: now },
    { id: 'bud_travel', category: 'Travel & Fuel', monthlyLimit: 10000, alertThresholdPct: 80, updatedAt: now },
    { id: 'bud_utilities', category: 'Utilities', monthlyLimit: 8000, alertThresholdPct: 85, updatedAt: now },
    { id: 'bud_office', category: 'Office & Supplies', monthlyLimit: 8000, alertThresholdPct: 80, updatedAt: now }
  ];

  const etlJobs: EtlJobRecord[] = [
    {
      id: 'job_seed_01',
      filename: 'synthetic_demo_ledger_jul_dec_2026.csv',
      format: 'csv',
      totalRows: transactions.length,
      loadedRows: transactions.length,
      duplicateRows: 0,
      errorRows: 0,
      durationMs: 14.2,
      throughputRowsPerSec: Math.round((transactions.length / 14.2) * 1000),
      status: 'completed',
      createdAt: '2026-12-26T08:30:00.000Z',
      executedBy: 'admin'
    }
  ];

  const firstAudit = await createAuditEntry({
    previous: null,
    actorRole: 'admin',
    action: 'DB_SEED',
    entityType: 'system',
    entityId: 'seed_v1',
    summary: `Initialized IndexedDB ledger with ${transactions.length} synthetic demo records and ${budgets.length} category budgets.`,
    timestamp: '2026-12-26T08:30:00.000Z'
  });

  const secondAudit = await createAuditEntry({
    previous: firstAudit,
    actorRole: 'admin',
    action: 'ETL_IMPORT',
    entityType: 'etl_job',
    entityId: 'job_seed_01',
    summary: `Committed initial 6-month baseline ETL batch (${transactions.length} loaded, 0 duplicates, 0 errors).`,
    timestamp: '2026-12-26T08:30:05.000Z'
  });

  return {
    transactions: transactions.sort((a, b) => b.date.localeCompare(a.date)),
    budgets,
    etlJobs,
    auditLogs: [firstAudit, secondAudit]
  };
}
