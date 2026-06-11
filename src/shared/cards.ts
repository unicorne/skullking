// Skull King card definitions and deck construction.

export type Suit = 'green' | 'yellow' | 'purple' | 'black';
export type SpecialType =
  | 'pirate'
  | 'tigress'
  | 'skullking'
  | 'mermaid'
  | 'escape'
  | 'loot'
  | 'kraken'
  | 'whale';

export interface SuitCard {
  id: string;
  kind: 'suit';
  suit: Suit;
  rank: number; // 1-14
}

export interface SpecialCard {
  id: string;
  kind: 'special';
  special: SpecialType;
  /** Index to distinguish duplicates (pirates 0-4, mermaids 0-1, escapes 0-4, loot 0-1) */
  idx: number;
  /** Pirate flavor name, for display */
  name?: string;
}

export type Card = SuitCard | SpecialCard;

/** How the Tigress was declared when played. */
export type TigressChoice = 'pirate' | 'escape';

export const SUITS: Suit[] = ['green', 'yellow', 'purple', 'black'];

export const PIRATE_NAMES = [
  'Rosie D’Laney',
  'Bendt the Bandit',
  'Rascal of Roatan',
  'Juanita Jade',
  'Harry the Giant',
];

export interface DeckOptions {
  loot?: boolean;
  kraken?: boolean;
  whale?: boolean;
}

export function buildDeck(opts: DeckOptions = {}): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 14; rank++) {
      deck.push({ id: `${suit}-${rank}`, kind: 'suit', suit, rank });
    }
  }
  for (let i = 0; i < 5; i++) {
    deck.push({ id: `pirate-${i}`, kind: 'special', special: 'pirate', idx: i, name: PIRATE_NAMES[i] });
  }
  deck.push({ id: 'tigress-0', kind: 'special', special: 'tigress', idx: 0, name: 'Tigress' });
  deck.push({ id: 'skullking-0', kind: 'special', special: 'skullking', idx: 0, name: 'Skull King' });
  for (let i = 0; i < 2; i++) {
    deck.push({ id: `mermaid-${i}`, kind: 'special', special: 'mermaid', idx: i });
  }
  for (let i = 0; i < 5; i++) {
    deck.push({ id: `escape-${i}`, kind: 'special', special: 'escape', idx: i });
  }
  if (opts.loot) {
    for (let i = 0; i < 2; i++) deck.push({ id: `loot-${i}`, kind: 'special', special: 'loot', idx: i });
  }
  if (opts.kraken) deck.push({ id: 'kraken-0', kind: 'special', special: 'kraken', idx: 0 });
  if (opts.whale) deck.push({ id: 'whale-0', kind: 'special', special: 'whale', idx: 0 });
  return deck;
}

export function isSuitCard(c: Card): c is SuitCard {
  return c.kind === 'suit';
}

export function isSpecial(c: Card, t?: SpecialType): c is SpecialCard {
  return c.kind === 'special' && (t === undefined || c.special === t);
}

export function cardById(id: string): Card {
  const all = buildDeck({ loot: true, kraken: true, whale: true });
  const found = all.find((c) => c.id === id);
  if (!found) throw new Error(`Unknown card id: ${id}`);
  return found;
}

export function cardLabel(c: Card): string {
  if (c.kind === 'suit') return `${c.suit} ${c.rank}`;
  return c.name ?? c.special;
}
