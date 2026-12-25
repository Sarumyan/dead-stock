/* Commendations: small violet stamps for curiosity. Never needed, never announced beforehand. */
export type RewardId =
  | 'goodDog' | 'forger' | 'musicLover' | 'teaTime' | 'haystack' | 'polite'
  | 'pounds' | 'lampPlay' | 'backs' | 'everyMonth' | 'noCard' | 'biscuits' | 'ownHand' | 'notYet' | 'byHeart';

export const REWARDS: Record<RewardId, { title: string; text: string }> = {
  goodDog: { title: 'Good dog', text: 'You worked out how much Director weighed through the years. Four kilos gained. All of it affection.' },
  forger: { title: 'Attempted forgery', text: 'You tried to change the books. The books did not notice.' },
  musicLover: { title: 'Music lover', text: 'You found Mr Sorn\u2019s reeds, strap and beeswax. The Bureau has seen nothing.' },
  teaTime: { title: 'Peppermint', text: 'One box, every month. Then the tea moved desks.' },
  haystack: { title: 'The whole haystack', text: 'You asked for every order there ever was. Mrs Moll heard the fan.' },
  polite: { title: 'Manners', text: 'You were polite to a computer.' },
  pounds: { title: 'Imperial weights', text: 'You found the pounds hiding among the kilos.' },
  lampPlay: { title: 'On, off, on, off', text: 'It is a good switch. You have checked.' },
  backs: { title: 'Both sides', text: 'You turned over every paper in the box.' },
  everyMonth: { title: 'I look every month', text: 'You ran Miss Dolk\u2019s own check on the staff accounts. It still gives nothing.' },
  noCard: { title: 'She had a reason', text: 'You found the orders without a card. There are five.' },
  biscuits: { title: 'Priorities', text: 'You found out that the firm spent more on dog biscuits than on tea.' },
  byHeart: { title: 'From memory', text: 'You typed an answer in yourself instead of asking for it. It was right, so Mrs Moll looked away.' },
  notYet: { title: 'Not yet', text: 'You would not sign. You could not say why, and you were right.' },
  ownHand: { title: 'Without a net', text: 'You closed the case without asking Benno once. He is fine. He is completely fine.' },
};
