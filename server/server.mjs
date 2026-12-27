/**
 * LedgerCraft Optional Reference REST Backend (Zero-Dependency Node 22 HTTP API)
 * Provides a production-style API blueprint mirroring the client-side IndexedDB engine.
 * Run locally with: node server/server.mjs
 */
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';

const PORT = Number(process.env.PORT || 4000);
const GENESIS_HASH = '0'.repeat(64);

const db = {
  transactions: new Map(),
  budgets: new Map(),
  auditLogs: []
};

function fingerprint(txn) {
  const canonical = [
    String(txn.date).trim(),
    String(txn.merchant).trim().toLowerCase(),
    Number(txn.amount).toFixed(2),
    String(txn.type).trim().toLowerCase(),
    String(txn.channel).trim().toUpperCase()
  ].join('|');
  return createHash('sha256').update(canonical).digest('hex').slice(0, 24);
}

function appendAudit(actorRole, action, entityType, entityId, summary) {
  const prev = db.auditLogs[db.auditLogs.length - 1] ?? null;
  const sequence = prev ? prev.sequence + 1 : 1;
  const prevHash = prev ? prev.hash : GENESIS_HASH;
  const timestamp = new Date().toISOString();
  const payload = [sequence, timestamp, actorRole, action, entityType, entityId, summary, prevHash].join('||');
  const hash = createHash('sha256').update(payload).digest('hex');
  const entry = { id: `aud_${sequence}`, sequence, timestamp, actorRole, action, entityType, entityId, summary, prevHash, hash };
  db.auditLogs.push(entry);
  return entry;
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN || 'http://localhost:5173',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Workspace-Role'
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host}`);
  const role = String(req.headers['x-workspace-role'] || 'auditor');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (url.pathname === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, { status: 'ok', service: 'ledgercraft-api', records: db.transactions.size });
  }

  if (url.pathname === '/api/transactions' && req.method === 'GET') {
    return sendJson(res, 200, { items: Array.from(db.transactions.values()) });
  }

  if (url.pathname === '/api/transactions' && req.method === 'POST') {
    if (!['admin', 'accountant'].includes(role)) {
      return sendJson(res, 403, { error: 'Forbidden: role cannot create transactions' });
    }
    try {
      const body = await readJsonBody(req);
      if (!body.date || !body.merchant || !(Number(body.amount) > 0)) {
        return sendJson(res, 400, { error: 'date, merchant, and positive amount are required' });
      }
      const fp = fingerprint(body);
      const duplicate = Array.from(db.transactions.values()).some((t) => t.fingerprint === fp);
      if (duplicate) {
        return sendJson(res, 409, { error: 'Duplicate transaction detected', fingerprint: fp });
      }
      const id = `txn_${Date.now().toString(36)}`;
      const record = { ...body, id, amount: Number(body.amount), fingerprint: fp };
      db.transactions.set(id, record);
      appendAudit(role, 'TXN_CREATE', 'transaction', id, `Created ${record.merchant} (${record.amount})`);
      return sendJson(res, 201, record);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (url.pathname.startsWith('/api/transactions/') && req.method === 'DELETE') {
    if (role !== 'admin') {
      return sendJson(res, 403, { error: 'Forbidden: only admin can delete transactions' });
    }
    const id = url.pathname.split('/').pop();
    if (!db.transactions.has(id)) return sendJson(res, 404, { error: 'Transaction not found' });
    db.transactions.delete(id);
    appendAudit(role, 'TXN_DELETE', 'transaction', id, `Deleted transaction ${id}`);
    return sendJson(res, 200, { deleted: id });
  }

  if (url.pathname === '/api/audit' && req.method === 'GET') {
    return sendJson(res, 200, { items: db.auditLogs });
  }

  return sendJson(res, 404, { error: 'Route not found' });
});

server.listen(PORT, () => {
  console.log(`LedgerCraft reference API running on http://localhost:${PORT}`);
});
