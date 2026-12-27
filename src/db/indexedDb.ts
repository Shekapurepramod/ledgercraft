import type {
  AuditLogEntry,
  BudgetLimit,
  EtlJobRecord,
  TransactionRecord
} from '../types/domain';

const DB_NAME = 'ledgercraft_nosql_v1';
const DB_VERSION = 1;

export type StoreName = 'transactions' | 'budgets' | 'etl_jobs' | 'audit_logs';

interface StoreMap {
  transactions: TransactionRecord;
  budgets: BudgetLimit;
  etl_jobs: EtlJobRecord;
  audit_logs: AuditLogEntry;
}

const memoryFallback: { [K in StoreName]: Map<string, StoreMap[K]> } = {
  transactions: new Map(),
  budgets: new Map(),
  etl_jobs: new Map(),
  audit_logs: new Map()
};

let dbPromise: Promise<IDBDatabase> | null = null;

export function isIndexedDbAvailable(): boolean {
  return typeof globalThis.indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const req = globalThis.indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;

      if (!db.objectStoreNames.contains('transactions')) {
        const txnStore = db.createObjectStore('transactions', { keyPath: 'id' });
        txnStore.createIndex('by_date', 'date', { unique: false });
        txnStore.createIndex('by_category', 'category', { unique: false });
        txnStore.createIndex('by_fingerprint', 'fingerprint', { unique: false });
      }

      if (!db.objectStoreNames.contains('budgets')) {
        const bStore = db.createObjectStore('budgets', { keyPath: 'id' });
        bStore.createIndex('by_category', 'category', { unique: true });
      }

      if (!db.objectStoreNames.contains('etl_jobs')) {
        db.createObjectStore('etl_jobs', { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains('audit_logs')) {
        const aStore = db.createObjectStore('audit_logs', { keyPath: 'id' });
        aStore.createIndex('by_sequence', 'sequence', { unique: true });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB.'));
  });

  return dbPromise;
}

export async function getAllRecords<K extends StoreName>(store: K): Promise<StoreMap[K][]> {
  if (!isIndexedDbAvailable()) {
    return Array.from(memoryFallback[store].values());
  }

  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result as StoreMap[K][]);
    req.onerror = () => reject(req.error ?? new Error(`Failed reading ${store}.`));
  });
}

export async function putRecord<K extends StoreName>(store: K, record: StoreMap[K]): Promise<void> {
  if (!isIndexedDbAvailable()) {
    memoryFallback[store].set(record.id, record);
    return;
  }

  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`Failed writing ${store}.`));
  });
}

export async function putBatch<K extends StoreName>(store: K, records: StoreMap[K][]): Promise<void> {
  if (records.length === 0) return;

  if (!isIndexedDbAvailable()) {
    records.forEach((r) => memoryFallback[store].set(r.id, r));
    return;
  }

  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const os = tx.objectStore(store);
    records.forEach((r) => os.put(r));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`Batch write failed on ${store}.`));
  });
}

export async function deleteRecord<K extends StoreName>(store: K, id: string): Promise<void> {
  if (!isIndexedDbAvailable()) {
    memoryFallback[store].delete(id);
    return;
  }

  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`Delete failed on ${store}.`));
  });
}

export async function clearStore<K extends StoreName>(store: K): Promise<void> {
  if (!isIndexedDbAvailable()) {
    memoryFallback[store].clear();
    return;
  }

  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`Clear failed on ${store}.`));
  });
}

export function getDatabaseBackendName(): 'IndexedDB' | 'In-Memory' {
  return isIndexedDbAvailable() ? 'IndexedDB' : 'In-Memory';
}
