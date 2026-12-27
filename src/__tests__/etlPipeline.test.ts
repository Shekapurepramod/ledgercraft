import { describe, expect, it } from 'vitest';
import {
  autoMapColumns,
  normalizeAmount,
  normalizeDate,
  normalizeMerchant,
  parseCsv,
  parseJsonDataset,
  runEtlPreview
} from '../engine/etlPipeline';
import { computeTransactionFingerprint } from '../engine/security';

describe('ETL Pipeline Engine', () => {
  it('parses RFC-4180 CSV with quoted commas and escaped quotes', () => {
    const csv = `Date,Narration,Debit,Credit,Mode\n26/12/2026,"AWS India, ""Mumbai""",1420.50,,CARD\n25/12/2026,NEFT/CLIENT,,50000.00,NEFT`;
    const parsed = parseCsv(csv);
    expect(parsed.format).toBe('csv');
    expect(parsed.headers).toEqual(['Date', 'Narration', 'Debit', 'Credit', 'Mode']);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rows[0].values.Narration).toBe('AWS India, "Mumbai"');
    expect(parsed.rows[1].values.Credit).toBe('50000.00');
  });

  it('parses JSON array datasets into normalized row structures', () => {
    const json = JSON.stringify([
      { txn_date: '2026-12-20', vendor: 'Vercel', amt: '-1680.00', channel: 'CARD' }
    ]);
    const parsed = parseJsonDataset(json);
    expect(parsed.format).toBe('json');
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.headers).toContain('vendor');
  });

  it('normalizes DD/MM/YYYY and YYYY-MM-DD dates and rejects invalid calendar dates', () => {
    expect(normalizeDate('26/12/2026')).toBe('2026-12-26');
    expect(normalizeDate('2026-07-05')).toBe('2026-07-05');
    expect(normalizeDate('31/02/2026')).toBeNull();
    expect(normalizeDate('99/99/2026')).toBeNull();
    expect(normalizeDate('')).toBeNull();
  });

  it('normalizes INR formatted numbers and merchants', () => {
    expect(normalizeAmount('₹1,25,400.50')).toBe(125400.5);
    expect(normalizeAmount('NaN')).toBeNull();
    expect(normalizeMerchant('UPI/ZOMATO/ORDER-89412')).toBe('Zomato');
    expect(normalizeMerchant('POS/AWS INDIA CLOUD')).toBe('AWS India Cloud');
  });

  it('auto-maps dual Debit/Credit columns accurately', () => {
    const mapped = autoMapColumns(['Date', 'Narration', 'Debit', 'Credit', 'Mode']);
    expect(mapped.date).toBe('Date');
    expect(mapped.merchant).toBe('Narration');
    expect(mapped.amount).toBe('Debit');
    expect(mapped.creditColumn).toBe('Credit');
    expect(mapped.channel).toBe('Mode');
  });

  it('deduplicates against both existing DB fingerprints and intra-batch duplicates, and quarantines bad rows', async () => {
    const existingFp = await computeTransactionFingerprint({
      date: '2026-12-20',
      merchant: 'Existing Vendor',
      amount: 500,
      type: 'expense',
      channel: 'UPI'
    });

    const csv = [
      'Date,Narration,Debit,Credit,Mode',
      '20/12/2026,UPI/Existing Vendor,500.00,,UPI', // exists in DB
      '21/12/2026,UPI/ZOMATO/ORDER-1,450.00,,UPI', // valid
      '21/12/2026,UPI/ZOMATO/ORDER-1,450.00,,UPI', // intra-batch duplicate
      '99/99/2026,UPI/Bad Date,250.00,,UPI', // invalid date
      '22/12/2026,NEFT/Missing Amt,,,NEFT', // missing amount
      '23/12/2026,NEFT/Client Acme,,25000.00,NEFT' // valid income
    ].join('\n');

    const dataset = parseCsv(csv);
    const auto = autoMapColumns(dataset.headers);

    const preview = await runEtlPreview({
      rows: dataset.rows,
      mapping: {
        date: auto.date,
        merchant: auto.merchant,
        description: auto.description,
        amount: auto.amount,
        type: auto.type,
        channel: auto.channel,
        category: auto.category,
        gstEligible: auto.gstEligible
      },
      creditColumn: auto.creditColumn,
      sourceFilename: 'unit_test.csv',
      existingFingerprints: new Set([existingFp])
    });

    expect(preview.validCount).toBe(2);
    expect(preview.duplicateCount).toBe(2);
    expect(preview.errorCount).toBe(2);
    expect(preview.throughputRowsPerSec).toBeGreaterThan(0);

    const validRecords = preview.staged.filter((r) => r.status === 'valid').map((r) => r.record!);
    expect(validRecords[0].category).toBe('Food & Dining');
    expect(validRecords[1].type).toBe('income');
    expect(validRecords[1].amount).toBe(25000);
  });
});
