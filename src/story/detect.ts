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
  const growing = r.rows.length >= 15 && r.columns.some((_, i) => {
    const kg = r.rows.map((row) => row[i]);
    return kg.includes(27) && kg.includes(31) && kg.every((k) => typeof k === 'number' && k >= 27 && k <= 31);
  });
  if (growing || (dog >= 15 && dog === r.rows.length && r.columns.length > 1) || (flat.includes(27) && flat.includes(31) && r.rows.length <= 3)) out.push('goodDog');
  const music = text.filter((t) => /reeds|leather strap|beeswax \(|parking, beeswax|sheet music/i.test(t)).length;
  if (music >= 3 && r.rows.length <= 60) out.push('musicLover');
  const tea = text.filter((t) => /peppermint tea/i.test(t)).length;
  if ((tea >= 15 && tea === r.rows.length) || (orders.size >= 15 && only(w.teaOrders))) out.push('teaTime');
  if (w.pounds.length && orders.size === w.pounds.length && only(w.pounds)) out.push('pounds');
  if (orders.size === 5 && only(w.walnut) && (r.columns.some((c) => /card/i.test(c)) || /index_cards/i.test(r.sql))) out.push('noCard');
  // Both totals side by side, in crowns: tea came to more than 100, a mere count never does.
  const line = (re: RegExp) => r.rows.find((row) => row.some((c) => typeof c === 'string' && re.test(c)));
  const biscuits = line(/^dog biscuits$/i);
  const teaRow = line(/^peppermint tea$/i);
  const more = (a: unknown, b: unknown) => typeof a === 'number' && typeof b === 'number' && b > 100 && a > b;
  if (biscuits && teaRow && r.rows.length <= 12 && biscuits.some((c, i) => !/_no$|weight|_id$/.test(r.columns[i]) && more(c, teaRow[i]))) out.push('biscuits');
  return out;
}

/** Miss Dolk's monthly check returns nothing, so it is recognised by its columns. */
export function isMonthlyCheck(sql: string, r: QueryResult): boolean {
  return r.rows.length === 0 && /staff/i.test(sql) && /suppliers/i.test(sql) && /bank_account/i.test(sql);
}
