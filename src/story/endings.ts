export const FALSE_CERT = {
  cause: 'Embezzlement, then fire',
  by: 'Irma Dolk, bookkeeper',
  button: 'Sign the certificate',
  wait: 'Not yet',
  /** Moll, if the player hesitates. */
  whyWait: 'Is something wrong with it? The orders say desk C. The staff table says Miss Dolk. If you have something better, I am listening.',
  /** The two answers to that. */
  feeling: 'It is only a feeling',
  giveIn: 'No. I will sign it',
  /** Said while she takes the pen herself. Then the lamp goes out, as after a signature. */
  mollSigns: 'Feelings go on Form 12, and we have run out of Form 12. It is late. I will sign it for you.',
};

/** Rolls after the false signature, then the lamp goes out and the tube thumps. */
export const FALSE_CREDITS: [string, string][] = [
  ['', 'Dead Stock'],
  ['Clerk, third class', 'You'], // see falseCredits()
  ['Head of Section', 'Agda Moll'],
  ['Archive', 'Benno'],
  ['Boiler', 'The boiler'],
  ['Director', 'Director'],
  ['Accordion', 'Name withheld at own request'],
  ['Walnut', 'None was used'],
  ['Computer program', 'I. Dolk'],
  ['', 'Thank you for playi'],
];

/** The clerk who would not sign is credited for it. */
export const falseCredits = (doubted: boolean): [string, string][] =>
  FALSE_CREDITS.map(([role, name]) => (doubted && name === 'You' ? [role, 'You, with a feeling'] : [role, name]));

export const TRUE_CERT = {
  heading: 'Certificate of Death (Company)',
  company: 'Halvet & Sorn, lamp makers, Vennby',
  causes: [
    { id: 'fire', text: 'Fire', say: 'The fire was the last thing that happened to it, not the first.' },
    { id: 'walnut', text: 'Walnut that was not there', say: '' },
    { id: 'dolk', text: 'Its bookkeeper', say: 'That name has been on this form once tonight already. It was wrong then too.' },
    { id: 'dog', text: 'The dog', say: 'He was only along for the ride.' },
  ],
  people: [
    { id: 'viktor', text: 'Viktor Halvet', say: 'He was in bed, drawing.' },
    { id: 'pauli', text: 'Pauli Sorn', say: 'He came third. That is his whole crime.' },
    { id: 'irma', text: 'Irma Dolk', say: 'No.' },
    { id: 'remi', text: 'Remi Kask', say: 'He believed in a tarpaulin. It is not against the law.' },
    { id: 'olle', text: 'Olle Tamm', say: 'He wrote down the truth five times. One person asked him.' },
    { id: 'casimir', text: 'Casimir Halvet', say: '' },
  ],
  rightCause: 'walnut',
  rightPerson: 'casimir',
  signed: 'So it is written down.',
};

export const EPILOGUE = [
  'Casimir Halvet told the court that he had been on a journey. The court asked him where the walnut had been on this journey.',
  'Remi Kask looks behind things now. Behind one tarpaulin he found another tarpaulin.',
  'Pauli Sorn came second the following year. He asked for his name to be printed.',
  'Olle Tamm is still at the gate. People ask him things now. He finds it tiring.',
  'Director weighs thirty-two kilos.',
  'The Bureau closed at five. It had never done that before.',
];

export const TITLE = {
  name: 'Dead Stock',
  line: 'The database shows what was recorded. The papers show what was true.',
  start: 'Open the case',
  resume: 'Go back to your desk',
  restart: 'Start again',
  about: 'A detective story in SQL. About an hour. Sound helps.',
};
