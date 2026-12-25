import type { QueryOutcome, WorldIndex } from '../types';

export interface TableInfo { name: string; columns: string[]; rows: number; note: string }

export interface Office {
  /** Runs one read-only question. Never throws. */
  run(sql: string): QueryOutcome;
  /** Tables the player can see now. index_cards only after the disk. */
  tables(): TableInfo[];
  insertDisk(): void;
  /** Takes the disk out again, for a new game on the same page. Optional, so that stand-ins need not have it. */
  ejectDisk?(): void;
  index: WorldIndex;
  /** Looks up a card whether or not the disk is in. */
  card(code: string): { order_no: number; item: string; filed_on: string } | undefined;
}
