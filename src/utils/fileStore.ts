const DB_NAME = 'intellimed_files_db';
const STORE_NAME = 'uploaded_documents';
const DB_VERSION = 1;

const memoryCache = new Map<string, string>();

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveOriginalFile(
  docId: string,
  dataUrl: string,
  fileName?: string,
  mimeType?: string
): Promise<void> {
  memoryCache.set(docId, dataUrl);
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(dataUrl, docId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Memory cache already retains the file for this session
  }

  // Best-effort persist to PostgreSQL backend when configured
  try {
    await fetch(`/api/files/${encodeURIComponent(docId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl, fileName, mimeType }),
    });
  } catch {
    // Ignore when backend DB is unavailable; IndexedDB/memory cache still has the file
  }
}

export async function getOriginalFile(docId: string): Promise<string | null> {
  const cached = memoryCache.get(docId);
  if (cached) return cached;

  try {
    const db = await openDb();
    const result = await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(docId);
      req.onsuccess = () => resolve((req.result as string | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (result) {
      memoryCache.set(docId, result);
      return result;
    }
  } catch {
    // Fall through to PostgreSQL lookup
  }

  try {
    const res = await fetch(`/api/files/${encodeURIComponent(docId)}`);
    if (res.ok) {
      const json = (await res.json()) as { dataUrl?: string };
      if (json.dataUrl) {
        memoryCache.set(docId, json.dataUrl);
        return json.dataUrl;
      }
    }
  } catch {
    // Ignore network/DB errors
  }

  return null;
}
