import type {
  Category,
  ColumnMapping,
  EtlPreviewResult,
  EtlStagedRow,
  EtlValidationIssue,
  PaymentChannel,
  RawTableRow,
  TransactionRecord,
  TransactionType
} from '../types/domain';
import { classifyTransaction } from './categorizer';
import { computeTransactionFingerprint } from './security';

export interface ParsedDataset {
  format: 'csv' | 'json';
  headers: string[];
  rows: RawTableRow[];
}

/**
 * RFC-4180 aware CSV parser supporting quoted commas, escaped quotes, and CRLF/LF newlines.
 */
export function parseCsv(content: string): ParsedDataset {
  const clean = content.replace(/^\uFEFF/, '').trim();
  if (!clean) {
    return { format: 'csv', headers: [], rows: [] };
  }

  const records: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      records.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      records.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((c) => c !== '')) {
    records.push(row);
  }

  if (records.length === 0) {
    return { format: 'csv', headers: [], rows: [] };
  }

  const headers = records[0].map((h, idx) => h || `col_${idx + 1}`);
  const rows: RawTableRow[] = records
    .slice(1)
    .filter((r) => r.some((v) => v !== ''))
    .map((cells, idx) => {
      const values: Record<string, string> = {};
      headers.forEach((h, colIdx) => {
        values[h] = cells[colIdx] ?? '';
      });
      return { rowIndex: idx + 2, values };
    });

  return { format: 'csv', headers, rows };
}

export function parseJsonDataset(content: string): ParsedDataset {
  const parsed: unknown = JSON.parse(content);
  const items = Array.isArray(parsed)
    ? parsed
    : typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as Record<string, unknown>).transactions)
      ? ((parsed as Record<string, unknown>).transactions as unknown[])
      : null;

  if (!items) {
    throw new Error('JSON must be an array of objects or contain a "transactions" array.');
  }

  const headerSet = new Set<string>();
  const rows: RawTableRow[] = items.map((item, idx) => {
    const obj = typeof item === 'object' && item !== null ? (item as Record<string, unknown>) : {};
    const values: Record<string, string> = {};
    Object.entries(obj).forEach(([k, v]) => {
      headerSet.add(k);
      values[k] = v === null || v === undefined ? '' : String(v).trim();
    });
    return { rowIndex: idx + 1, values };
  });

  return { format: 'json', headers: Array.from(headerSet), rows };
}

export function detectDataset(filename: string, content: string): ParsedDataset {
  const trimmed = content.trim();
  if (filename.toLowerCase().endsWith('.json') || trimmed.startsWith('[') || trimmed.startsWith('{')) {
    return parseJsonDataset(trimmed);
  }
  return parseCsv(trimmed);
}

export function autoMapColumns(headers: string[]): ColumnMapping & { creditColumn: string } {
  const find = (patterns: RegExp[]): string => {
    for (const pattern of patterns) {
      const hit = headers.find((h) => pattern.test(h.toLowerCase()));
      if (hit) return hit;
    }
    return '';
  };

  const debitCol = find([/^debit/, /withdrawal/, /dr_amt/]);
  const creditCol = find([/^credit/, /deposit/, /cr_amt/]);

  return {
    date: find([/date/, /txn_date/, /posted/]),
    merchant: find([/merchant/, /vendor/, /payee/, /narration/, /particular/]),
    description: find([/memo/, /desc/, /remark/, /note/, /narration/]),
    amount: debitCol || find([/^amt/, /amount/, /value/, /total/]),
    creditColumn: creditCol,
    type: find([/^type/, /dr_cr/, /direction/]),
    channel: find([/mode/, /channel/, /method/, /rail/]),
    category: find([/category/, /categoryhint/, /tag/]),
    gstEligible: find([/gst/, /tax_deductible/])
  };
}

export function normalizeDate(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;

  // YYYY-MM-DD
  let m = value.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (m) {
    const [, y, mo, d] = m;
    return validateCalendarDate(Number(y), Number(mo), Number(d));
  }

  // DD/MM/YYYY or DD-MM-YYYY
  m = value.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (m) {
    const [, d, mo, y] = m;
    return validateCalendarDate(Number(y), Number(mo), Number(d));
  }

  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getUTCFullYear();
    const mo = parsed.getUTCMonth() + 1;
    const d = parsed.getUTCDate();
    return validateCalendarDate(y, mo, d);
  }

  return null;
}

function validateCalendarDate(year: number, month: number, day: number): string | null {
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() + 1 !== month ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function normalizeAmount(raw: string): number | null {
  const cleaned = raw.replace(/[₹$,\s]/g, '').trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return null;
  return num;
}

export function normalizeMerchant(raw: string): string {
  const cleaned = raw
    .replace(/^(UPI|NEFT|IMPS|POS|CARD|ACH)\s*[/\-:]\s*/i, '')
    .replace(/[/\-_]+(ORDER|TXN|INV)?[-_]?\d+$/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return 'Unknown Merchant';
  return cleaned
    .toLowerCase()
    .split(' ')
    .map((word) => {
      if (['aws', 'hpcl', 'msedcl', 'gst', 'ui', 'api', 'saas', 'upi', 'neft', 'imps'].includes(word)) {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

function normalizeChannel(raw: string, context: string): PaymentChannel {
  const val = `${raw} ${context}`.toUpperCase();
  if (val.includes('UPI')) return 'UPI';
  if (val.includes('NEFT')) return 'NEFT';
  if (val.includes('IMPS')) return 'IMPS';
  if (val.includes('CARD') || val.includes('POS')) return 'CARD';
  if (val.includes('CASH')) return 'CASH';
  return 'BANK';
}

export interface RunEtlOptions {
  rows: RawTableRow[];
  mapping: ColumnMapping;
  creditColumn?: string;
  sourceFilename: string;
  existingFingerprints: Set<string>;
}

export async function runEtlPreview(options: RunEtlOptions): Promise<EtlPreviewResult> {
  const start = performance.now();
  const seenInBatch = new Set<string>();
  const staged: EtlStagedRow[] = [];
  let validCount = 0;
  let duplicateCount = 0;
  let errorCount = 0;
  let warningCount = 0;
  const nowIso = new Date().toISOString();

  for (const row of options.rows) {
    const issues: EtlValidationIssue[] = [];
    const get = (col?: string) => (col ? (row.values[col] ?? '').trim() : '');

    // 1. Date validation
    const rawDate = get(options.mapping.date);
    const isoDate = normalizeDate(rawDate);
    if (!isoDate) {
      issues.push({
        rowIndex: row.rowIndex,
        field: 'date',
        message: rawDate ? `Unparseable or invalid date "${rawDate}".` : 'Date field is required.',
        severity: 'error'
      });
    }

    // 2. Amount & type resolution (supports Debit/Credit dual-column OR single signed column)
    let amount: number | null = null;
    let type: TransactionType = 'expense';

    const rawDebitOrAmt = get(options.mapping.amount);
    const rawCredit = get(options.creditColumn);
    const rawType = get(options.mapping.type).toLowerCase();

    if (options.creditColumn && (rawCredit !== '' || rawDebitOrAmt !== '')) {
      const creditVal = normalizeAmount(rawCredit);
      const debitVal = normalizeAmount(rawDebitOrAmt);
      if (creditVal !== null && creditVal > 0) {
        amount = creditVal;
        type = 'income';
      } else if (debitVal !== null && debitVal > 0) {
        amount = debitVal;
        type = 'expense';
      }
    } else if (rawDebitOrAmt !== '') {
      const parsed = normalizeAmount(rawDebitOrAmt);
      if (parsed !== null && parsed !== 0) {
        if (rawType.includes('credit') || rawType === 'cr' || rawType === 'income') {
          type = 'income';
          amount = Math.abs(parsed);
        } else if (rawType.includes('debit') || rawType === 'dr' || rawType === 'expense') {
          type = 'expense';
          amount = Math.abs(parsed);
        } else {
          type = parsed > 0 ? 'income' : 'expense';
          amount = Math.abs(parsed);
        }
      }
    }

    if (amount === null || amount <= 0) {
      issues.push({
        rowIndex: row.rowIndex,
        field: 'amount',
        message: 'Valid non-zero numeric amount is required.',
        severity: 'error'
      });
    }

    // 3. Merchant & Description cleanup
    const rawMerchant = get(options.mapping.merchant);
    const rawDesc = get(options.mapping.description) || rawMerchant;
    const merchant = normalizeMerchant(rawMerchant || rawDesc);

    if (!rawMerchant && !rawDesc) {
      issues.push({
        rowIndex: row.rowIndex,
        field: 'merchant',
        message: 'Merchant/narration missing; defaulted to Unknown Merchant.',
        severity: 'warning'
      });
      warningCount += 1;
    }

    if (issues.some((i) => i.severity === 'error') || !isoDate || amount === null) {
      errorCount += 1;
      staged.push({
        rowIndex: row.rowIndex,
        raw: row.values,
        status: 'error',
        issues
      });
      continue;
    }

    // 4. Channel, Classification & GST suggestion
    const channel = normalizeChannel(get(options.mapping.channel), `${rawMerchant} ${rawDesc}`);
    const categoryHint = get(options.mapping.category);
    const classification = classifyTransaction(`${rawMerchant} ${rawDesc}`, type, categoryHint);

    const rawGst = get(options.mapping.gstEligible).toLowerCase();
    const gstEligible =
      rawGst === 'true' || rawGst === 'yes' || rawGst === '1'
        ? true
        : rawGst === 'false' || rawGst === 'no' || rawGst === '0'
          ? false
          : classification.suggestedGstEligible;

    // 5. Deduplication fingerprint (SHA-256)
    const fingerprint = await computeTransactionFingerprint({
      date: isoDate,
      merchant,
      amount,
      type,
      channel
    });

    const record: TransactionRecord = {
      id: `txn_${Date.now().toString(36)}_${row.rowIndex}_${fingerprint.slice(0, 6)}`,
      date: isoDate,
      merchant,
      description: rawDesc || merchant,
      amount: Number(amount.toFixed(2)),
      type,
      category: classification.category as Category,
      channel,
      gstEligible,
      gstRate: gstEligible ? classification.suggestedGstRate || 18 : 0,
      source: options.sourceFilename,
      fingerprint,
      confidence: classification.confidence,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    if (options.existingFingerprints.has(fingerprint) || seenInBatch.has(fingerprint)) {
      duplicateCount += 1;
      warningCount += 1;
      issues.push({
        rowIndex: row.rowIndex,
        field: 'fingerprint',
        message: options.existingFingerprints.has(fingerprint)
          ? 'Duplicate of an existing transaction in IndexedDB.'
          : 'Duplicate row detected within this upload batch.',
        severity: 'warning'
      });
      staged.push({
        rowIndex: row.rowIndex,
        raw: row.values,
        status: 'duplicate',
        issues,
        record
      });
    } else {
      seenInBatch.add(fingerprint);
      validCount += 1;
      staged.push({
        rowIndex: row.rowIndex,
        raw: row.values,
        status: 'valid',
        issues,
        record
      });
    }
  }

  const durationMs = Math.max(0.2, Number((performance.now() - start).toFixed(2)));
  const throughputRowsPerSec = Math.round((options.rows.length / durationMs) * 1000);

  return {
    staged,
    validCount,
    duplicateCount,
    errorCount,
    warningCount,
    durationMs,
    throughputRowsPerSec
  };
}
