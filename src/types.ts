// Shared contracts. Change these only together with DESIGN.md.
export type Cell = string | number | null;

export interface QueryResult {
  sql: string;
  columns: string[];
  rows: Cell[][];
  ms: number;
}

export type QueryOutcome =
  | {
      ok: true; result: QueryResult;
      /** Only with an empty result, and only when a slightly different question would have found rows:
       *  capital letters, a near miss (= where LIKE was meant, or LIKE without %), a date not written '1998-11-14',
       *  or an account number or date without quotes, which is a subtraction. */
      nearMiss?: 'case' | 'like' | 'date' | 'quote';
      /** The whole sentence to show under an empty result, already filled in. Set with 'quote'. */
      hint?: string;
    }
  | { ok: false; message: string; raw: string; quip?: string };

export type DeskId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

/** Facts about the generated world that the story needs in order to judge a result. */
export interface WorldIndex {
  orderNos: Set<number>;
  deskOfOrder: Map<number, DeskId>;
  orderOfSlip: Map<number, number>;
  orderOfPayment: Map<number, number>;
  orderOfCard: Map<string, number>;
  /** The five walnut orders, oldest first. */
  walnut: number[];
  /** Days on which the walnut was ordered or weighed. */
  walnutDates: Set<string>;
  /** What the scale said about an order, all its slips added up, and what it should have weighed. Only orders with a slip. */
  weighed: Map<number, { kgIn: number; kgOut: number; book: number }>;
  /** Innocent orders that look wrong on the weighbridge. */
  pounds: number[];
  twoTrips: number[];
  noSlip: number[];
  dropped: number[];
  /** Claim number of the 22 July 1998 expense paid to 7731-905. */
  slipUpClaim: number;
  /** Claims honestly paid straight to a real supplier. */
  honestDirectClaims: number[];
  accordionClaims: number[];
  teaOrders: number[];
}

export type PaperId =
  | 'appointment' | 'cover' | 'claim' | 'police' | 'statements' | 'licence'
  | 'murray' | 'scale' | 'fairclaim' | 'clipping'
  | 'register' | 'notice' | 'deskcard'
  | 'watchman' | 'locksmith' | 'hospital'
  | 'letter' | 'parcel';

export type BoxId = 'b1' | 'b2' | 'b3' | 'b4' | 'b5' | 'b6' | 'b7' | 'b8' | 'b9' | 'b10' | 'b11';

export interface Verdict { ok: boolean; say: string }

export interface Slot {
  id: string;
  kind: 'result' | 'paper' | 'card';
  label: string;
}

export interface Box {
  id: BoxId;
  number: number;
  question: string;
  /** One or two plain sentences under the question. */
  note: string;
  slots: Slot[];
  /** Page of Miss Dolk's manual that helps here. */
  manual: string;
  /** Benno's three hints, gentle to nearly complete. */
  hints: [string, string, string];
  /** In a box with two slots: what he says when only this slot is still empty. */
  hintsFor?: Record<string, [string, string, string]>;
  /** What the form shows once the box is filled. */
  finding: string;
}

export type Sender = 'moll' | 'benno' | 'casimir' | 'machine' | 'dolk';

export interface Mail {
  id: string;
  from: Sender;
  /** Paragraphs. */
  text: string[];
  papers?: PaperId[];
  /** The floppy disk: adds index_cards and the card file. */
  disk?: boolean;
}

export type Act = 'title' | 'one' | 'falseEnding' | 'two' | 'epilogue';
