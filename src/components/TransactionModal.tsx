import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { ALL_CATEGORIES, classifyTransaction } from '../engine/categorizer';
import type { TransactionDraft } from '../hooks/useLedgerStore';
import type { Category, PaymentChannel, TransactionRecord, TransactionType } from '../types/domain';

interface TransactionModalProps {
  open: boolean;
  editing: TransactionRecord | null;
  onClose: () => void;
  onSubmit: (draft: TransactionDraft) => Promise<boolean>;
}

const CHANNELS: PaymentChannel[] = ['UPI', 'NEFT', 'IMPS', 'CARD', 'BANK', 'CASH'];
const GST_RATES = [0, 5, 12, 18, 28];

export function TransactionModal({ open, editing, onClose, onSubmit }: TransactionModalProps) {
  const [date, setDate] = useState('2026-12-26');
  const [merchant, setMerchant] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState<Category>('Other');
  const [channel, setChannel] = useState<PaymentChannel>('UPI');
  const [gstEligible, setGstEligible] = useState(false);
  const [gstRate, setGstRate] = useState(0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editing) {
      setDate(editing.date);
      setMerchant(editing.merchant);
      setDescription(editing.description);
      setAmount(String(editing.amount));
      setType(editing.type);
      setCategory(editing.category);
      setChannel(editing.channel);
      setGstEligible(editing.gstEligible);
      setGstRate(editing.gstRate);
    } else {
      setDate('2026-12-26');
      setMerchant('');
      setDescription('');
      setAmount('');
      setType('expense');
      setCategory('Cloud & SaaS');
      setChannel('UPI');
      setGstEligible(true);
      setGstRate(18);
    }
  }, [open, editing]);

  const handleAutoCategorize = () => {
    const res = classifyTransaction(`${merchant} ${description}`, type);
    setCategory(res.category);
    setGstEligible(res.suggestedGstEligible);
    setGstRate(res.suggestedGstRate);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!date) {
      setError('Please select a valid date.');
      return;
    }
    if (!merchant.trim()) {
      setError('Merchant or counterparty name is required.');
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Amount must be a positive number.');
      return;
    }

    setSaving(true);
    const ok = await onSubmit({
      date,
      merchant: merchant.trim(),
      description: description.trim() || merchant.trim(),
      amount: numeric,
      type,
      category,
      channel,
      gstEligible,
      gstRate: gstEligible ? gstRate : 0
    });
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="txn-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <motion.div
            className="modal"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          >
        <div className="modal-header">
          <h2 id="txn-modal-title" className="modal-title">
            {editing ? 'Edit Transaction' : 'Record New Transaction'}
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleFormSubmit}>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="txn-type">Entry Type</label>
              <select
                id="txn-type"
                className="select"
                value={type}
                onChange={(e) => setType(e.target.value as TransactionType)}
              >
                <option value="expense">Expense (Outflow)</option>
                <option value="income">Income (Inflow)</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="txn-date">Date</label>
              <input
                id="txn-date"
                type="date"
                className="input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="field form-span-2">
              <label htmlFor="txn-merchant">Merchant / Counterparty</label>
              <input
                id="txn-merchant"
                type="text"
                className="input"
                placeholder="e.g., AWS India Cloud Services"
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                required
              />
            </div>

            <div className="field form-span-2">
              <label htmlFor="txn-desc">Description / Memo</label>
              <input
                id="txn-desc"
                type="text"
                className="input"
                placeholder="Optional invoice number or note"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="txn-amount">Amount (INR ₹)</label>
              <input
                id="txn-amount"
                type="number"
                step="0.01"
                min="0.01"
                className="input mono"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="txn-channel">Payment Channel</label>
              <select
                id="txn-channel"
                className="select"
                value={channel}
                onChange={(e) => setChannel(e.target.value as PaymentChannel)}
              >
                {CHANNELS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="txn-category">Category</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <select
                  id="txn-category"
                  className="select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Category)}
                >
                  {ALL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ height: 36, flexShrink: 0 }}
                  onClick={handleAutoCategorize}
                  title="Suggest category using keyword classifier"
                >
                  <Sparkles size={14} />
                  Auto
                </button>
              </div>
            </div>

            <div className="field">
              <label htmlFor="txn-gst-rate">GST Rate</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 36 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 500, margin: 0 }}>
                  <input
                    id="txn-gst-eligible"
                    type="checkbox"
                    checked={gstEligible}
                    onChange={(e) => {
                      setGstEligible(e.target.checked);
                      if (e.target.checked && gstRate === 0) setGstRate(18);
                    }}
                  />
                  GST eligible
                </label>
                {gstEligible && (
                  <select
                    id="txn-gst-rate"
                    className="select"
                    style={{ width: 92 }}
                    value={gstRate}
                    onChange={(e) => setGstRate(Number(e.target.value))}
                  >
                    {GST_RATES.map((r) => (
                      <option key={r} value={r}>
                        {r}%
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>

          {error && (
            <div className="callout danger" style={{ marginTop: 14 }}>
              {error}
            </div>
          )}

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button id="txn-submit-btn" type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Transaction'}
            </button>
          </div>
        </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
