import type { PaperId } from '../types';
/** STUB: owned by the papers artist. Keep these exports and props. */
export interface PaperMeta { title: string; width: number; height: number }
export const PAPER_META: Record<PaperId, PaperMeta> = Object.fromEntries(
  (['appointment','cover','claim','police','statements','licence','murray','scale','fairclaim','clipping','register','notice','deskcard','watchman','locksmith','hospital','letter','parcel'] as PaperId[])
    .map((id) => [id, { title: id, width: 520, height: 680 }]),
) as Record<PaperId, PaperMeta>;
/** front, back, or held to the light (front with the back showing through, mirrored). */
export function PaperView({ id, side }: { id: PaperId; side: 'front' | 'back' | 'lit' }) {
  return <div style={{ width: 520, height: 680, background: '#f5efdc', color: '#222', padding: 24 }}>{id} ({side})</div>;
}
