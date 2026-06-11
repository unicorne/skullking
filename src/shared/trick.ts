// Trick resolution: who wins a completed trick, what suit must be followed.

import { Card, Suit, TigressChoice, isSpecial, isSuitCard } from './cards';

export interface PlayedCard {
  playerIdx: number;
  card: Card;
  /** Required when card is the tigress */
  tigressAs?: TigressChoice;
}

/** Treat tigress according to its declaration. */
function effectiveSpecial(p: PlayedCard): string | null {
  if (p.card.kind !== 'special') return null;
  if (p.card.special === 'tigress') return p.tigressAs === 'pirate' ? 'pirate' : 'escape';
  if (p.card.special === 'loot') return 'escape';
  return p.card.special;
}

function isEscapeLike(p: PlayedCard): boolean {
  return effectiveSpecial(p) === 'escape';
}

function isPirateLike(p: PlayedCard): boolean {
  return effectiveSpecial(p) === 'pirate';
}

/**
 * The lead suit that must be followed, given the cards played so far.
 * Escapes/loot/tigress-as-escape lead: next suited card sets the suit.
 * Character cards (pirate/mermaid/SK/tigress-as-pirate) lead: no lead suit.
 * Kraken/Whale lead: no lead suit.
 */
export function leadSuit(plays: PlayedCard[]): Suit | null {
  for (const p of plays) {
    if (isSuitCard(p.card)) return p.card.suit;
    const eff = effectiveSpecial(p);
    if (eff === 'escape') continue; // next card sets the suit
    // pirate, mermaid, skullking, kraken, whale: no lead suit to follow
    return null;
  }
  return null;
}

/** Cards from `hand` that may legally be played given the trick so far. */
export function legalPlays(hand: Card[], plays: PlayedCard[]): Card[] {
  const suit = leadSuit(plays);
  if (suit === null) return hand.slice();
  const inSuit = hand.filter((c) => isSuitCard(c) && c.suit === suit);
  if (inSuit.length === 0) return hand.slice();
  // May play any special at any time, or must follow suit with suited cards.
  return hand.filter((c) => c.kind === 'special' || (isSuitCard(c) && c.suit === suit));
}

export interface TrickResult {
  /** Index into plays[] of the winning card; -1 if the trick is destroyed (kraken / all-special whale) */
  winnerPlayIdx: number;
  /** Player who leads next trick (kraken: would-be winner) */
  nextLeaderPlayerIdx: number;
  /** Whether the trick's cards are discarded (kraken or whale-with-only-specials) */
  destroyed: boolean;
  /** kraken/whale annotation for UI */
  event?: 'kraken' | 'whale';
}

/** Resolve a trick ignoring kraken/whale (classic rules). Returns index into plays. */
function resolveClassic(plays: PlayedCard[]): number {
  // Mermaid beats SK if both present with a pirate too? Rule: if Pirate + SK + Mermaid all in
  // trick, mermaid wins. Pairwise: SK beats pirates, mermaid beats SK, pirate beats mermaid.
  const sk = plays.findIndex((p) => effectiveSpecial(p) === 'skullking');
  const firstMermaid = plays.findIndex((p) => effectiveSpecial(p) === 'mermaid');
  const firstPirate = plays.findIndex((p) => isPirateLike(p));

  if (sk >= 0 && firstMermaid >= 0) return firstMermaid; // mermaid captures SK (even with pirates)
  if (sk >= 0) return sk; // SK beats everything else
  if (firstPirate >= 0 && firstMermaid >= 0) return firstPirate; // pirate beats mermaid
  if (firstPirate >= 0) return firstPirate;
  if (firstMermaid >= 0) return firstMermaid;

  // Only suited cards and escapes remain.
  const suit = leadSuit(plays);
  const suited = plays
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => isSuitCard(p.card));
  if (suited.length === 0) {
    // All escapes: first played wins.
    return 0;
  }
  const trumps = suited.filter(({ p }) => (p.card as any).suit === 'black');
  const pool = trumps.length > 0 ? trumps : suited.filter(({ p }) => (p.card as any).suit === suit);
  // If nothing follows lead suit (lead was special-set to null already handled), fall back:
  const candidates = pool.length > 0 ? pool : suited;
  let best = candidates[0];
  for (const c of candidates) {
    if ((c.p.card as any).rank > (best.p.card as any).rank) best = c;
  }
  return best.i;
}

/** Resolve under White Whale: specials destroyed, highest number wins regardless of suit. */
function resolveWhale(plays: PlayedCard[]): number {
  let bestIdx = -1;
  let bestRank = -1;
  for (let i = 0; i < plays.length; i++) {
    const c = plays[i].card;
    if (isSuitCard(c) && c.rank > bestRank) {
      bestRank = c.rank;
      bestIdx = i; // strict > keeps the first-played on ties
    }
  }
  return bestIdx; // -1 if only specials were played
}

export function resolveTrick(plays: PlayedCard[]): TrickResult {
  const krakenIdx = plays.findIndex((p) => isSpecial(p.card, 'kraken'));
  const whaleIdx = plays.findIndex((p) => isSpecial(p.card, 'whale'));

  // Both played: the one played SECOND determines the action.
  let mode: 'classic' | 'kraken' | 'whale' = 'classic';
  if (krakenIdx >= 0 && whaleIdx >= 0) mode = krakenIdx > whaleIdx ? 'kraken' : 'whale';
  else if (krakenIdx >= 0) mode = 'kraken';
  else if (whaleIdx >= 0) mode = 'whale';

  const sansBeasts = plays.filter((p) => !isSpecial(p.card, 'kraken') && !isSpecial(p.card, 'whale'));

  if (mode === 'kraken') {
    // Trick destroyed; next trick led by the player who WOULD have won (ignoring beasts).
    let nextLeader: number;
    if (sansBeasts.length === 0) {
      nextLeader = plays[0].playerIdx;
    } else {
      const w = resolveClassic(sansBeasts);
      nextLeader = sansBeasts[w].playerIdx;
    }
    return { winnerPlayIdx: -1, nextLeaderPlayerIdx: nextLeader, destroyed: true, event: 'kraken' };
  }

  if (mode === 'whale') {
    const w = resolveWhale(plays);
    if (w === -1) {
      // Only specials: trick discarded; would-have-won (classic, sans beasts) leads next.
      const nextLeader =
        sansBeasts.length > 0 ? sansBeasts[resolveClassic(sansBeasts)].playerIdx : plays[0].playerIdx;
      return { winnerPlayIdx: -1, nextLeaderPlayerIdx: nextLeader, destroyed: true, event: 'whale' };
    }
    return { winnerPlayIdx: w, nextLeaderPlayerIdx: plays[w].playerIdx, destroyed: false, event: 'whale' };
  }

  const w = resolveClassic(plays);
  return { winnerPlayIdx: w, nextLeaderPlayerIdx: plays[w].playerIdx, destroyed: false };
}

/** Bonus points awarded to the trick winner's pile from a (non-destroyed) trick. */
export interface TrickBonuses {
  /** +10 per standard 14, +20 for black 14 */
  fourteens: number;
  /** +20 per mermaid captured by pirate-like winner */
  mermaidsByPirate: number;
  /** +30 per pirate captured by SK winner */
  piratesBySk: number;
  /** +40 if SK captured by mermaid winner */
  skByMermaid: number;
}

export function trickBonuses(plays: PlayedCard[], winnerPlayIdx: number): TrickBonuses {
  const out: TrickBonuses = { fourteens: 0, mermaidsByPirate: 0, piratesBySk: 0, skByMermaid: 0 };
  if (winnerPlayIdx < 0) return out;
  const winner = plays[winnerPlayIdx];
  const wEff = effectiveSpecial(winner);

  for (const p of plays) {
    if (isSuitCard(p.card) && p.card.rank === 14) {
      out.fourteens += p.card.suit === 'black' ? 20 : 10;
    }
  }
  if (wEff === 'pirate') {
    out.mermaidsByPirate = 20 * plays.filter((p) => effectiveSpecial(p) === 'mermaid').length;
  }
  if (wEff === 'skullking') {
    out.piratesBySk = 30 * plays.filter((p) => isPirateLike(p)).length;
  }
  if (wEff === 'mermaid') {
    out.skByMermaid = plays.some((p) => effectiveSpecial(p) === 'skullking') ? 40 : 0;
  }
  return out;
}

export function totalBonus(b: TrickBonuses): number {
  return b.fourteens + b.mermaidsByPirate + b.piratesBySk + b.skByMermaid;
}
