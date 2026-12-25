/* sql.js, plus the one thing it does not offer: stopping a question that runs too long. */
import initSqlJs from 'sql.js/dist/sql-wasm-inline.js';
import type { Database, SqlJsStatic } from 'sql.js';

let sql: SqlJsStatic | undefined;
let wasm: { memory: WebAssembly.Memory; table: WebAssembly.Table } | undefined;

async function load(): Promise<SqlJsStatic> {
  if (sql) return sql;
  // Keep hold of the memory and the function table while sql.js starts. It does not hand them out itself.
  const real = WebAssembly.instantiate;
  (WebAssembly as { instantiate: unknown }).instantiate = async (...args: unknown[]) => {
    const made = await (real as unknown as (...a: unknown[]) => Promise<WebAssembly.WebAssemblyInstantiatedSource | WebAssembly.Instance>)(...args);
    const instance = 'instance' in made ? made.instance : made;
    const parts = Object.values(instance.exports);
    const memory = parts.find((p) => p instanceof WebAssembly.Memory) as WebAssembly.Memory | undefined;
    const table = parts.find((p) => p instanceof WebAssembly.Table) as WebAssembly.Table | undefined;
    if (memory && table) wasm = { memory, table };
    return made;
  };
  try {
    sql = await initSqlJs({ useOldExtensionFunctions: false });
  } finally {
    (WebAssembly as { instantiate: unknown }).instantiate = real;
  }
  return sql;
}

/**
 * Where `sqlite3.xProgress`, `pProgressArg` and `nProgressOps` are, in 32-bit words, in the SQLite of sql.js 1.17.0.
 * This is what sqlite3_progress_handler() would set, but sql.js does not export it. test/db-engine.test.ts fails if a new
 * version of sql.js moves them, and openTimed() checks once more when the page opens.
 */
const X_PROGRESS = 95;
const EVERY = 4000;

/** A tiny WebAssembly module that turns a JavaScript function into one that SQLite can call: (i32) -> i32. */
const BRIDGE = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 6, 1, 96, 1, 127, 1, 127, 2, 7, 1, 1, 101, 1, 102, 0, 0, 7, 5, 1, 1, 102, 0, 0]);

export interface TimedDatabase {
  db: Database;
  /** Runs `work`; SQLite gives up with "interrupted" when it takes longer than `ms`. */
  within<T>(ms: number, work: () => T): T;
  /** False if the stop could not be fitted. Questions are then only stopped between two rows. */
  canStop: boolean;
}

export async function openTimed(): Promise<TimedDatabase> {
  const SQL = await load();
  const db = new SQL.Database();
  let deadline = Infinity;
  let calls = 0;
  let canStop = false;

  if (wasm) {
    const { memory, table } = wasm;
    const tick = () => { calls++; return performance.now() > deadline ? 1 : 0; };
    const bridge = new WebAssembly.Instance(new WebAssembly.Module(BRIDGE), { e: { f: tick } });
    const slot = table.grow(1);
    table.set(slot, bridge.exports.f as () => number);
    const at = ((db as unknown as { db: number }).db >> 2) + X_PROGRESS;
    const words = () => new Int32Array(memory.buffer);
    if (words()[at] === 0 && words()[at + 1] === 0 && words()[at + 2] === 0) {
      words().set([slot, 0, EVERY], at);
      db.exec('WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n LIMIT 5000) SELECT COUNT(*) FROM n');
      canStop = calls > 0;
      if (!canStop) words().set([0, 0, 0], at);
    }
  }
  return {
    db, canStop,
    within(ms, work) {
      deadline = performance.now() + ms;
      try { return work(); } finally { deadline = Infinity; }
    },
  };
}
