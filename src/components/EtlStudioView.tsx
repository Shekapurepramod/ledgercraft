import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Play,
  RotateCcw,
  Upload
} from 'lucide-react';
import { formatINR } from '../engine/analytics';
import { SAMPLE_SME_JSON, SAMPLE_UPI_CSV } from '../db/sampleFixtures';
import { TiltCard } from './motion/TiltCard';
import {
  autoMapColumns,
  detectDataset,
  runEtlPreview,
  type ParsedDataset
} from '../engine/etlPipeline';
import type {
  ColumnMapping,
  EtlJobRecord,
  EtlPreviewResult,
  RolePermissions,
  TransactionRecord
} from '../types/domain';

interface EtlStudioViewProps {
  existingFingerprints: Set<string>;
  etlJobs: EtlJobRecord[];
  permissions: RolePermissions;
  onCommit: (params: {
    records: TransactionRecord[];
    filename: string;
    format: 'csv' | 'json';
    totalRows: number;
    duplicateRows: number;
    errorRows: number;
    durationMs: number;
    throughputRowsPerSec: number;
  }) => Promise<boolean>;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

const EMPTY_MAPPING: ColumnMapping = {
  date: '',
  merchant: '',
  description: '',
  amount: '',
  type: '',
  channel: '',
  category: '',
  gstEligible: ''
};

export function EtlStudioView({
  existingFingerprints,
  etlJobs,
  permissions,
  onCommit,
  onNotify
}: EtlStudioViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [dragging, setDragging] = useState(false);
  const [filename, setFilename] = useState('');
  const [rawText, setRawText] = useState('');
  const [dataset, setDataset] = useState<ParsedDataset | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>(EMPTY_MAPPING);
  const [creditColumn, setCreditColumn] = useState('');
  const [preview, setPreview] = useState<EtlPreviewResult | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'valid' | 'duplicate' | 'error'>('all');
  const [processing, setProcessing] = useState(false);

  const loadContent = (name: string, content: string) => {
    try {
      const parsed = detectDataset(name, content);
      if (parsed.rows.length === 0) {
        onNotify('No data rows found in the provided file.', 'warning');
        return;
      }
      const auto = autoMapColumns(parsed.headers);
      setFilename(name);
      setDataset(parsed);
      setMapping({
        date: auto.date,
        merchant: auto.merchant,
        description: auto.description,
        amount: auto.amount,
        type: auto.type,
        channel: auto.channel,
        category: auto.category,
        gstEligible: auto.gstEligible
      });
      setCreditColumn(auto.creditColumn);
      setPreview(null);
      setStep(2);
      onNotify(`Extracted ${parsed.rows.length} rows (${parsed.format.toUpperCase()}) from ${name}.`, 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to parse file.', 'error');
    }
  };

  const handleFilePick = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    loadContent(file.name, text);
  };

  const loadSample = (sampleName: string, content: string) => {
    loadContent(sampleName, content);
  };

  const handleRunTransform = async () => {
    if (!dataset) return;
    if (!mapping.date || !mapping.amount) {
      onNotify('Please map both Date and Amount (or Debit) columns before validating.', 'warning');
      return;
    }
    setProcessing(true);
    const result = await runEtlPreview({
      rows: dataset.rows,
      mapping,
      creditColumn: creditColumn || undefined,
      sourceFilename: filename,
      existingFingerprints
    });
    setPreview(result);
    setProcessing(false);
    setFilterStatus('all');
    setStep(3);
  };

  const handleCommitLoad = async () => {
    if (!dataset || !preview) return;
    const validRecords = preview.staged
      .filter((s) => s.status === 'valid' && s.record)
      .map((s) => s.record as TransactionRecord);

    if (validRecords.length === 0) {
      onNotify('No valid non-duplicate rows to load.', 'warning');
      return;
    }

    setProcessing(true);
    const ok = await onCommit({
      records: validRecords,
      filename,
      format: dataset.format,
      totalRows: dataset.rows.length,
      duplicateRows: preview.duplicateCount,
      errorRows: preview.errorCount,
      durationMs: preview.durationMs,
      throughputRowsPerSec: preview.throughputRowsPerSec
    });
    setProcessing(false);
    if (ok) setStep(4);
  };

  const handleReset = () => {
    setStep(1);
    setFilename('');
    setRawText('');
    setDataset(null);
    setMapping(EMPTY_MAPPING);
    setCreditColumn('');
    setPreview(null);
  };

  const visibleStaged =
    preview?.staged.filter((r) => filterStatus === 'all' || r.status === filterStatus) ?? [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">ETL Pipeline Studio</h1>
          <p className="page-subtitle">
            4-stage client-side ingestion: Extract CSV/JSON → Map &amp; Normalize → Validate &amp; SHA-256 Dedupe → Transactional Load.
          </p>
        </div>
        {step > 1 && (
          <button type="button" className="btn btn-secondary" onClick={handleReset}>
            <RotateCcw size={15} />
            New Pipeline Run
          </button>
        )}
      </div>

      {!permissions.canRunEtl && (
        <div className="callout warning" style={{ marginBottom: 16 }}>
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            Current demo role (<strong>{permissions.label}</strong>) is read-only. Switch to Owner or Accountant in the sidebar to commit ETL imports.
          </span>
        </div>
      )}

      {/* Stepper */}
      <div className="stepper" role="list" aria-label="ETL stages">
        {[
          { n: 1, title: '1. Extract' },
          { n: 2, title: '2. Map & Transform' },
          { n: 3, title: '3. Validate & Dedupe' },
          { n: 4, title: '4. Load Complete' }
        ].map((item) => (
          <div
            key={item.n}
            role="listitem"
            className={`step ${step === item.n ? 'active' : step > item.n ? 'done' : ''}`}
          >
            <div className="step-num">{step > item.n ? '✓' : item.n}</div>
            <span>{item.title}</span>
          </div>
        ))}
      </div>

      {/* Stage 1: Extract */}
      {step === 1 && (
        <div className="grid-main-side">
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Upload Bank / UPI Statement</h2>
                <p className="card-caption">Files stay 100% in browser memory — nothing is uploaded to any server.</p>
              </div>
            </div>

            <div
              className={`dropzone ${dragging ? 'dragging' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void handleFilePick(e.dataTransfer.files[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.json,text/csv,application/json"
                className="sr-only"
                onChange={(e) => void handleFilePick(e.target.files?.[0])}
              />
              <Upload size={28} color="#0f766e" style={{ marginBottom: 8 }} />
              <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--ink-primary)' }}>
                Drop CSV or JSON file here, or click to browse
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--ink-tertiary)', marginTop: 4 }}>
                Supports RFC-4180 quoted CSVs, dual Debit/Credit columns, or signed JSON arrays
              </p>
            </div>

            <div style={{ marginTop: 18 }}>
              <label
                htmlFor="etl-raw-paste"
                style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}
              >
                Or paste raw CSV / JSON snippet
              </label>
              <textarea
                id="etl-raw-paste"
                className="textarea mono"
                placeholder="Date,Narration,Debit,Credit,Mode&#10;26/12/2026,UPI/ZOMATO/123,450,,UPI"
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-primary"
                style={{ marginTop: 10 }}
                disabled={!rawText.trim()}
                onClick={() => loadContent('pasted_batch.csv', rawText)}
              >
                <Play size={14} />
                Parse Pasted Data
              </button>
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Try Sample Dirty Datasets</h2>
                <p className="card-caption">Pre-built test fixtures demonstrating cleaning, dedupe &amp; error quarantine.</p>
              </div>
            </div>

            <div className="stack-sm">
              <div className="alert-item" style={{ flexDirection: 'column', gap: 10 }}>
                <div>
                  <div className="alert-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <FileSpreadsheet size={15} color="#0f766e" />
                    messy_upi_statement.csv
                  </div>
                  <p className="alert-desc">
                    19 rows with DD/MM/YYYY dates, dual Debit/Credit columns, duplicate UPI rows, invalid date (<code>99/99/2026</code>), and missing amount.
                  </p>
                </div>
                <button
                  id="btn-load-sample-csv"
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => loadSample('messy_upi_statement.csv', SAMPLE_UPI_CSV)}
                >
                  Load Sample CSV
                </button>
              </div>

              <div className="alert-item" style={{ flexDirection: 'column', gap: 10 }}>
                <div>
                  <div className="alert-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Database size={15} color="#1d4ed8" />
                    sme_card_batch.json
                  </div>
                  <p className="alert-desc">
                    6 corporate card JSON objects with signed amounts, GST flags, auto-categorization targets, and 1 corrupted <code>NaN</code> row.
                  </p>
                </div>
                <button
                  id="btn-load-sample-json"
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => loadSample('sme_card_batch.json', SAMPLE_SME_JSON)}
                >
                  Load Sample JSON
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Stage 2: Column Mapping */}
      {step === 2 && dataset && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Schema Mapping — {filename}</h2>
              <p className="card-caption">
                Detected {dataset.headers.length} columns and {dataset.rows.length} rows ({dataset.format.toUpperCase()}). Confirm mappings below.
              </p>
            </div>
            <button
              id="btn-run-validation"
              type="button"
              className="btn btn-primary"
              disabled={processing}
              onClick={() => void handleRunTransform()}
            >
              <Play size={14} />
              {processing ? 'Processing...' : 'Transform & Validate'}
            </button>
          </div>

          <div className="form-grid" style={{ marginBottom: 20 }}>
            {[
              { key: 'date', label: 'Date Column *', required: true },
              { key: 'merchant', label: 'Merchant / Narration', required: false },
              { key: 'amount', label: 'Amount or Debit Column *', required: true },
              { key: 'description', label: 'Memo / Description', required: false },
              { key: 'type', label: 'Type (Dr/Cr) Column', required: false },
              { key: 'channel', label: 'Payment Channel', required: false },
              { key: 'category', label: 'Category Hint', required: false },
              { key: 'gstEligible', label: 'GST Eligible Flag', required: false }
            ].map(({ key, label }) => (
              <div key={key} className="field">
                <label htmlFor={`map-${key}`}>{label}</label>
                <select
                  id={`map-${key}`}
                  className="select"
                  value={mapping[key as keyof ColumnMapping]}
                  onChange={(e) =>
                    setMapping((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                >
                  <option value="">— Not mapped —</option>
                  {dataset.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            ))}

            <div className="field">
              <label htmlFor="map-credit">Optional Credit Column (for Dual Debit/Credit)</label>
              <select
                id="map-credit"
                className="select"
                value={creditColumn}
                onChange={(e) => setCreditColumn(e.target.value)}
              >
                <option value="">— Single signed amount column —</option>
                {dataset.headers.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Row</th>
                  {dataset.headers.map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dataset.rows.slice(0, 5).map((r) => (
                  <tr key={r.rowIndex}>
                    <td className="mono">{r.rowIndex}</td>
                    {dataset.headers.map((h) => (
                      <td key={h} style={{ fontSize: 12 }}>
                        {r.values[h] || <span style={{ color: 'var(--ink-muted)' }}>empty</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Stage 3: Validate & Deduplicate */}
      {step === 3 && preview && (
        <div className="stack-md">
          <div className="grid-kpi" style={{ marginBottom: 0 }}>
            <TiltCard>
              <div className="kpi-card">
                <div className="kpi-top"><span>Ready to Load</span></div>
                <div className="kpi-value" style={{ color: 'var(--success)' }}>{preview.validCount}</div>
                <div className="kpi-meta">Unique &amp; schema-valid</div>
              </div>
            </TiltCard>
            <TiltCard>
              <div className="kpi-card">
                <div className="kpi-top"><span>Duplicates Skipped</span></div>
                <div className="kpi-value" style={{ color: 'var(--warning)' }}>{preview.duplicateCount}</div>
                <div className="kpi-meta">SHA-256 fingerprint match</div>
              </div>
            </TiltCard>
            <TiltCard>
              <div className="kpi-card">
                <div className="kpi-top"><span>Quarantined Errors</span></div>
                <div className="kpi-value" style={{ color: 'var(--danger)' }}>{preview.errorCount}</div>
                <div className="kpi-meta">Rejected safely</div>
              </div>
            </TiltCard>
            <TiltCard>
              <div className="kpi-card">
                <div className="kpi-top"><span>Pipeline Speed</span></div>
                <div className="kpi-value mono">{preview.durationMs}ms</div>
                <div className="kpi-meta">{preview.throughputRowsPerSec.toLocaleString()} rows/sec</div>
              </div>
            </TiltCard>
          </div>

          <section className="card">
            <div className="card-header">
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(['all', 'valid', 'duplicate', 'error'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`btn btn-sm ${filterStatus === status ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setFilterStatus(status)}
                  >
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setStep(2)}>
                  Back to Map
                </button>
                <button
                  id="btn-commit-etl"
                  type="button"
                  className="btn btn-primary"
                  disabled={!permissions.canRunEtl || preview.validCount === 0 || processing}
                  onClick={() => void handleCommitLoad()}
                >
                  <CheckCircle2 size={15} />
                  Load {preview.validCount} Valid Rows
                </button>
              </div>
            </div>

            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Row</th>
                    <th>Status</th>
                    <th>Normalized Output</th>
                    <th>Category (Conf.)</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                    <th>Validation Notes / Fingerprint</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleStaged.map((s) => (
                    <tr key={s.rowIndex}>
                      <td className="mono">{s.rowIndex}</td>
                      <td>
                        <span
                          className={`badge ${
                            s.status === 'valid'
                              ? 'badge-success'
                              : s.status === 'duplicate'
                                ? 'badge-warning'
                                : 'badge-danger'
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td>
                        {s.record ? (
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>{s.record.merchant}</div>
                            <div className="mono" style={{ fontSize: 11.5, color: 'var(--ink-tertiary)' }}>
                              {s.record.date} · {s.record.channel}
                            </div>
                          </div>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--ink-tertiary)' }}>
                            {Object.values(s.raw).filter(Boolean).join(' | ')}
                          </span>
                        )}
                      </td>
                      <td>
                        {s.record ? (
                          <span className="badge badge-neutral">
                            {s.record.category} ({Math.round((s.record.confidence ?? 0) * 100)}%)
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className={`num ${s.record?.type === 'income' ? 'amount-income' : 'amount-expense'}`}>
                        {s.record
                          ? `${s.record.type === 'income' ? '+' : '−'}${formatINR(s.record.amount, true)}`
                          : '—'}
                      </td>
                      <td style={{ fontSize: 12 }}>
                        {s.issues.length > 0 ? (
                          s.issues.map((issue, idx) => (
                            <div
                              key={idx}
                              style={{ color: issue.severity === 'error' ? 'var(--danger)' : 'var(--warning)' }}
                            >
                              {issue.field}: {issue.message}
                            </div>
                          ))
                        ) : (
                          <span className="hash-chip">{s.record?.fingerprint.slice(0, 14)}…</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Stage 4: Complete */}
      {step === 4 && preview && (
        <section className="card" style={{ textAlign: 'center', padding: '40px 24px' }}>
          <CheckCircle2 size={42} color="#047857" style={{ marginBottom: 12 }} />
          <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>ETL Batch Committed Successfully</h2>
          <p style={{ color: 'var(--ink-tertiary)', maxWidth: 520, margin: '0 auto 20px' }}>
            Loaded <strong>{preview.validCount}</strong> unique normalized records from{' '}
            <span className="mono">{filename}</span> into IndexedDB in{' '}
            <span className="mono">{preview.durationMs}ms</span>, skipped{' '}
            <strong>{preview.duplicateCount}</strong> duplicates, and quarantined{' '}
            <strong>{preview.errorCount}</strong> malformed rows.
          </p>
          <button type="button" className="btn btn-primary" onClick={handleReset}>
            Run Another Import
          </button>
        </section>
      )}

      {/* ETL Job History */}
      <section className="card" style={{ marginTop: 20 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">ETL Job Execution History</h2>
            <p className="card-caption">Recorded audit log of batch ingestion performance</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Filename</th>
                <th>Format</th>
                <th>Total</th>
                <th>Loaded</th>
                <th>Dupes</th>
                <th>Errors</th>
                <th>Latency</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {etlJobs.map((job) => (
                <tr key={job.id}>
                  <td className="mono" style={{ fontSize: 12 }}>{job.filename}</td>
                  <td><span className="badge badge-neutral">{job.format.toUpperCase()}</span></td>
                  <td className="mono">{job.totalRows}</td>
                  <td className="mono" style={{ color: 'var(--success)' }}>{job.loadedRows}</td>
                  <td className="mono">{job.duplicateRows}</td>
                  <td className="mono" style={{ color: job.errorRows > 0 ? 'var(--danger)' : undefined }}>
                    {job.errorRows}
                  </td>
                  <td className="mono">{job.durationMs}ms</td>
                  <td>
                    <span
                      className={`badge ${
                        job.status === 'completed'
                          ? 'badge-success'
                          : job.status === 'partial'
                            ? 'badge-warning'
                            : 'badge-danger'
                      }`}
                    >
                      {job.status}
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
