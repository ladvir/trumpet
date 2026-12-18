import type { Entry } from './library';

function transaction<T>(mode: IDBTransactionMode, run: (tx: IDBTransaction) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const request = indexedDB.open('trumpet', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('entries', { keyPath: 'id' });
      request.result.createObjectStore('files');
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      try {
        const tx = db.transaction(['entries', 'files'], mode);
        const result = run(tx);
        tx.oncomplete = () => resolve(result.result);
        tx.onabort = () => reject(tx.error);
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}

export async function list() {
  const entries = await transaction<Entry[]>('readonly', tx => tx.objectStore('entries').getAll());
  return entries.sort((a, b) => b.opened - a.opened || b.id - a.id);
}

export async function read(id: number) {
  const bytes = await transaction<Uint8Array>('readonly', tx => tx.objectStore('files').get(id));
  if (!bytes) throw Error('Skladba v knihovně chybí.');
  return bytes;
}

export async function save(entry: Entry, data?: Uint8Array) {
  await transaction('readwrite', tx => {
    if (data) tx.objectStore('files').add(data, entry.id);
    return tx.objectStore('entries').put(entry);
  });
}

export async function remove(id: number) {
  await transaction('readwrite', tx => {
    tx.objectStore('files').delete(id);
    return tx.objectStore('entries').delete(id);
  });
}
