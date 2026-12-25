import type { QueryResult, WorldIndex } from '../types';
import type { RewardId } from './rewards';
import { ordersPerRow } from './boxes';

/** Small stamps for curiosity, recognised from what came back, never from the text of the query. */
export function rewardsFor(r: QueryResult, w: WorldIndex): RewardId[] {
  const out: RewardId[] = [];
  const flat = r.rows.flat();
  const text = flat.filter((c): c is string => typeof c === 'string');
  const orders = new Set(ordersPerRow(r, w).filter((o): o is number => o !== undefined));
  const only = (list: number[]) => orders.size > 0 && [...orders].every((o) => list.includes(o));

  if (r.rows.length >= w.orderNos.size && orders.size === w.orderNos.size) out.push('haystack');
  const dog = text.filter((t) => /director/i.test(t)).length;
  if ((dog >= 15 && dog === r.rows.length && r.columns.length > 1) || (flat.includes(27) && flat.includes(31) && r.rows.length <= 3)) out.push('goodDog');
  const music = text.filter((t) => /reeds|leather strap|beeswax \(|parking, beeswax|sheet music/i.test(t)).length;
  if (music >= 3 && r.rows.length <= 60) out.push('musicLover');
  const tea = text.filter((t) => /peppermint tea/i.test(t)).length;
  if ((tea >= 15 && tea === r.rows.length) || (orders.size >= 15 && only(w.teaOrders))) out.push('teaTime');
  if (w.pounds.length && orders.size === w.pounds.length && only(w.pounds)) out.push('pounds');
  if (orders.size === 5 && only(w.walnut) && r.columns.some((c) => /card/i.test(c))) out.push('noCard');
  const biscuits = r.rows.some((row) => row.some((c) => typeof c === 'string' && /dog biscuits/i.test(c)));
  const teaRow = r.rows.some((row) => row.some((c) => typeof c === 'string' && /peppermint tea/i.test(c)));
  if (biscuits && teaRow && r.rows.length <= 12) out.push('biscuits');
  return out;
}

/** Miss Dolk's monthly check returns nothing, so it is recognised by its columns. */
export function isMonthlyCheck(sql: string, r: QueryResult): boolean {
  return r.rows.length === 0 && /staff/i.test(sql) && /suppliers/i.test(sql) && /bank_account/i.test(sql);
}
