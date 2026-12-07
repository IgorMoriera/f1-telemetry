// DuckDB-WASM, loaded on demand. It reads Parquet files straight from the Hugging Face dataset with HTTP
// range requests, so only the columns and row groups a chart needs are downloaded.
import * as duckdb from '@duckdb/duckdb-wasm';
import ehWasm from '@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url';
import ehWorker from '@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url';
import { dataUrl } from '../config';

let dbPromise: Promise<duckdb.AsyncDuckDB> | null = null;
const registered = new Set<string>();

async function init(): Promise<duckdb.AsyncDuckDB> {
  // Only the exception-handling build is shipped (every current browser supports it); `mvp` points to the same
  // files because the type requires it and it keeps the deploy about 35 MB smaller.
  const entry = { mainModule: ehWasm, mainWorker: ehWorker };
  const bundle = await duckdb.selectBundle({ mvp: entry, eh: entry });
  const worker = new Worker(bundle.mainWorker!);
  const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), worker);
  await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
  return db;
}

/** The shared database instance (created on first use). */
export function getDb(): Promise<duckdb.AsyncDuckDB> {
  dbPromise ??= init();
  return dbPromise;
}

/** Make a remote Parquet file queryable under `alias` (idempotent). */
export async function attach(alias: string, path: string): Promise<void> {
  if (registered.has(alias)) return;
  const db = await getDb();
  await db.registerFileURL(alias, dataUrl(path), duckdb.DuckDBDataProtocol.HTTP, false);
  registered.add(alias);
}

/** Convert Arrow values to plain JS: BigInt -> number, Date stays. */
function plain(value: unknown): unknown {
  if (typeof value === 'bigint') return Number(value);
  return value;
}

/** Run SQL and return plain row objects. */
export async function query<T = Record<string, unknown>>(sql: string): Promise<T[]> {
  const db = await getDb();
  const conn = await db.connect();
  try {
    const table = await conn.query(sql);
    const fields = table.schema.fields.map((f) => f.name);
    const out: Record<string, unknown>[] = [];
    for (const row of table) {
      const rec: Record<string, unknown> = {};
      for (const f of fields) rec[f] = plain((row as unknown as Record<string, unknown>)[f]);
      out.push(rec);
    }
    return out as T[];
  } finally {
    await conn.close();
  }
}

/** Shorthand: `parquet('history/results.parquet')` -> a registered alias to use in FROM. */
export async function parquet(path: string): Promise<string> {
  const alias = path.replace(/[^a-zA-Z0-9]+/g, '_');
  await attach(alias, path);
  return `read_parquet('${alias}')`;
}
