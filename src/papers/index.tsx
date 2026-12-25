import type { PaperId } from '../types';
import './papers.css';
import { PAPERS } from './papers';
import { Sheet } from './sheet';

export interface PaperMeta { title: string; width: number; height: number }

export const PAPER_META = Object.fromEntries(
  Object.entries(PAPERS).map(([id, { title, width, height }]) => [id, { title, width, height }]),
) as Record<PaperId, PaperMeta>;

/** front, back, or held to the light (front with the back showing through, mirrored). */
export function PaperView({ id, side }: { id: PaperId; side: 'front' | 'back' | 'lit' }) {
  return <Sheet id={id} def={PAPERS[id]} side={side} />;
}
