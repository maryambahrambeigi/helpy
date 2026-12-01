import type { SyncOp, SyncResult } from "./types";

const DB_NAME = "helpy";
const STORE = "queue";

export type QueueItem = { id: string; op: SyncOp; createdAt: string };

function openDb() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T> | void) {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const store = tx.objectStore(STORE);
      const request = fn(store);
      tx.oncomplete = () => resolve(request && "result" in request ? request.result : (undefined as T));
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function listQueue() {
  const db = await openDb();
  try {
    return await new Promise<QueueItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const request = tx.objectStore(STORE).getAll();
      request.onsuccess = () => {
        const items = (request.result as QueueItem[]).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        resolve(items);
      };
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export async function enqueue(op: SyncOp) {
  await withStore("readwrite", (store) => {
    store.put({ id: op.id, op, createdAt: new Date().toISOString() } satisfies QueueItem);
  });
  try {
    const registration = await navigator.serviceWorker?.ready;
    const sync = (
      registration as ServiceWorkerRegistration & { sync?: { register(tag: string): Promise<void> } }
    )?.sync;
    await sync?.register("helpy-flush");
  } catch {
    // Background Sync is optional. The page also flushes when a signal returns.
  }
}

async function removeIds(ids: string[]) {
  if (ids.length === 0) return;
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      const store = tx.objectStore(STORE);
      ids.forEach((id) => store.delete(id));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

const LOGICAL = new Set([
  "too_much",
  "invalid",
  "not_found",
  "not_your_claim",
  "photo_too_large",
  "bad_quantity",
]);

let flushing: Promise<{ sent: number; failed: number }> | null = null;

export function flushQueue() {
  if (flushing) return flushing;
  flushing = doFlush().finally(() => {
    flushing = null;
  });
  return flushing;
}

async function doFlush(): Promise<{ sent: number; failed: number }> {
  const items = await listQueue();
  if (items.length === 0 || !navigator.onLine) return { sent: 0, failed: 0 };
  const chunk = items.slice(0, 20);
  let response: Response;
  try {
    response = await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ops: chunk.map((item) => item.op) }),
    });
  } catch {
    return { sent: 0, failed: 0 };
  }
  if (!response.ok) return { sent: 0, failed: 0 };
  const data = (await response.json()) as { results?: SyncResult[] };
  const done: string[] = [];
  let failed = 0;
  for (const result of data.results ?? []) {
    done.push(result.id);
    if (!result.ok) failed += 1;
  }
  await removeIds(done);
  const more = items.length > 20 ? await doFlush() : { sent: 0, failed: 0 };
  return { sent: done.length - failed + more.sent, failed: failed + more.failed };
}

export async function sendOp(op: SyncOp): Promise<{ queued: boolean; result?: SyncResult }> {
  if (!navigator.onLine) {
    await enqueue(op);
    return { queued: true };
  }
  try {
    const response = await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ops: [op] }),
    });
    if (!response.ok) throw new Error("network");
    const data = (await response.json()) as { results?: SyncResult[] };
    const result = data.results?.[0];
    if (!result) throw new Error("network");
    if (!result.ok) throw new Error(result.error || "invalid");
    return { queued: false, result };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (LOGICAL.has(message)) throw error;
    await enqueue(op);
    return { queued: true };
  }
}
