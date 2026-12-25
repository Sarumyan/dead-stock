import type { BoxId, Mail, PaperId } from '../types';

/** Papers already in the box when the case is opened. */
export const START_PAPERS: PaperId[] = ['appointment', 'cover', 'claim', 'police', 'statements', 'licence'];

export const MAIL: Record<string, Mail> = {
  welcome: {
    id: 'welcome', from: 'moll',
    text: [
      'Good evening. This is your first body.',
      'Halvet & Sorn, lamp makers. Born 1961, died this winter. The computer is theirs. The box is theirs. The chair is ours, please do not lean back in it.',
      'Fill in Form 9. When you have asked the computer something and like the answer, press \u201cAttach this answer\u201d, and I will tell you whether I like it too.',
      'If you are stuck, send a tube to Benno in the archive. He will be delighted. Keep it short or he will come up.',
    ],
  },
  afterB2: {
    id: 'afterB2', from: 'moll',
    text: [
      'I have read your slip twice, and then I put my glasses on and read it again.',
      'An insurer paid 84,000 crowns for something that weighs less than my sister\u2019s child.',
    ],
  },
  afterB3: {
    id: 'afterB3', from: 'benno',
    text: [
      'A dog!! I have put his licence number on my wall.',
      'More papers for you. They were filed under \u201cMiscellaneous\u201d, which is where I also keep my lunch.',
      'Two of them are about things that look wrong and are not. The pink one looks fine and is not. Mr Sorn was at the lamp fair in November. The lamp fair is in March and September. I looked.',
    ],
    papers: ['murray', 'scale', 'fairclaim'],
  },
  sornFound: {
    id: 'sornFound', from: 'benno',
    text: [
      'I have found Mr Sorn on the fourteenth. He was not at the lamp fair. He was not at desk C either.',
      'Please be kind about it. I have read the last line to the boiler twice.',
    ],
    papers: ['clipping'],
  },
  afterB4: {
    id: 'afterB4', from: 'casimir',
    text: [
      'Hi! Casimir here, just touching base!',
      'Mrs Moll copies me in on progress. Procedure 4. Love a procedure!',
      'So sad about the walnut. I always felt Irma was a little too fond of those books. But I\u2019d never say that!',
    ],
  },
  afterB6: {
    id: 'afterB6', from: 'moll',
    text: [
      'So. A bookkeeper invents a supplier, pays it five times, and burns the store before anybody looks behind the tarpaulin. It is tidy. The police thought so as well.',
      'You may sign the form now. We could all go home.',
    ],
  },
  thump: {
    id: 'thump', from: 'benno',
    text: [
      'Sorry! Sorry. I know you were just finishing.',
      'It is only that I was feeling behind the radiator, because I had lost a radish, and there were things there. A page from a church book. A floppy disk. A notice. A card.',
      'I think they fell out of your box when somebody was tidying it.',
      'It is probably nothing. It is the date that bothers me.',
    ],
    papers: ['register', 'notice', 'deskcard'],
    disk: true,
  },
  reopened: {
    id: 'reopened', from: 'moll',
    text: [
      'You have signed a form that is not true. That happens. What does not happen, in this Bureau, is leaving it like that.',
      'I have crossed out your signature. I used a ruler.',
    ],
  },
  mollSigned: {
    id: 'mollSigned', from: 'moll',
    text: [
      'I have signed a form that is not true. In twenty-six years I had not done that.',
      'You did say \u201cnot yet\u201d. I have written that down as well.',
      'I have crossed out my signature. I used a ruler.',
    ],
  },
  afterB7: {
    id: 'afterB7', from: 'casimir',
    text: [
      'Hey! Heard you\u2019re taking another look. Very proactive!',
      'Quick thought: let\u2019s not lose sight of the big picture! Closure is a gift.',
      'Also, small thing, if any old notices turned up, no need to read both sides. Think of the paper!',
    ],
  },
  afterB9: {
    id: 'afterB9', from: 'benno',
    text: [
      'I have been reading about the fire. I read it to the boiler, and the boiler went quiet.',
      'Here are the night watchman, the locksmith and the hospital. The hospital wrote to us only last week. You ask them about a fire and they tell you about a wristwatch.',
    ],
    papers: ['watchman', 'locksmith', 'hospital'],
  },
  afterB10: {
    id: 'afterB10', from: 'moll',
    text: [
      'We know who. The fire was on the Monday evening. On the Tuesday, at eight, they were going to count the stock, also behind the tarpaulin. So we know why.',
      'I would like to hear it from the one person who worked it out before us.',
      'She left something behind. She would not have made it easy, and she would not have made it unfair.',
    ],
  },
  afterCard: {
    id: 'afterCard', from: 'moll',
    text: [
      'I have read it.',
      'Please fill in the form again. Take the good pen.',
    ],
  },
  casimirLast: {
    id: 'casimirLast', from: 'casimir',
    text: [
      'Wow. Okay. So many facts!',
      'Two gentlemen have just come in, so I\u2019ll have to run. They would like some more.',
    ],
  },
};

/** What the tube brings after a box is filled. */
export const AFTER_BOX: Partial<Record<BoxId, string[]>> = {
  b2: ['afterB2'],
  b3: ['afterB3'],
  b4: ['afterB4'],
  b6: ['afterB6'],
  b7: ['sornFound', 'afterB7'],
  b9: ['afterB9'],
  b10: ['afterB10'],
  b11: ['afterCard'],
};
