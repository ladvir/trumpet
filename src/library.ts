import { openDatabaseAsync } from 'expo-sqlite';

export type Entry = { id: number; name: string; opened: number };

async function connect() {
  const db = await openDatabaseAsync('trumpet.db');
  await db.execAsync(`CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, opened INTEGER NOT NULL, data BLOB NOT NULL
  )`);
  return db;
}

let connection: ReturnType<typeof connect> | undefined;
const database = () => connection ??= connect();

export async function list() {
  return (await database()).getAllAsync<Entry>('SELECT id, name, opened FROM scores ORDER BY opened DESC, id DESC');
}

export async function read(id: number) {
  const row = await (await database()).getFirstAsync<{ data: Uint8Array }>('SELECT data FROM scores WHERE id = ?', id);
  if (!row) throw Error('Skladba v knihovně chybí.');
  return row.data;
}

export async function save(entry: Entry, data?: Uint8Array) {
  const db = await database();
  if (data) {
    await db.runAsync('INSERT INTO scores VALUES (?, ?, ?, ?)', entry.id, entry.name, entry.opened, data);
  } else {
    const result = await db.runAsync('UPDATE scores SET name = ?, opened = ? WHERE id = ?', entry.name, entry.opened, entry.id);
    if (!result.changes) throw Error('Skladba v knihovně chybí.');
  }
}

export async function remove(id: number) {
  await (await database()).runAsync('DELETE FROM scores WHERE id = ?', id);
}
