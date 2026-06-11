// Inference about hidden cards: which cards are unseen, which suits opponents
// are void in, and sampling (determinizing) opponent hands consistent with that.

import { buildDeck, Card, isSuitCard, Suit } from '../cards';
import { Rng, shuffle } from '../rng';
import { leadSuit, PlayedCard } from '../trick';
import { BotView } from './types';

export interface Knowledge {
  /** cards not in my hand and not yet played */
  unseen: Card[];
  /** per player: set of suits they are known to be void in */
  voids: Array<Set<Suit>>;
  /** current hand sizes of all players */
  handSizes: number[];
}

export function deriveKnowledge(view: BotView): Knowledge {
  const playedIds = new Set<string>();
  for (const t of view.completedTricks) for (const p of t.plays) playedIds.add(p.card.id);
  for (const p of view.currentTrick) playedIds.add(p.card.id);
  const myIds = new Set(view.myHand.map((c) => c.id));
  const unseen = buildDeck(view.deckOptions).filter((c) => !playedIds.has(c.id) && !myIds.has(c.id));

  const voids: Array<Set<Suit>> = Array.from({ length: view.playerCount }, () => new Set());
  const allTrickPlays: PlayedCard[][] = [
    ...view.completedTricks.map((t) => t.plays),
    ...(view.currentTrick.length > 0 ? [view.currentTrick] : []),
  ];
  for (const plays of allTrickPlays) {
    for (let i = 0; i < plays.length; i++) {
      const prior = plays.slice(0, i);
      const suit = leadSuit(prior);
      if (suit === null) continue;
      const p = plays[i];
      // Playing an off-suit SUITED card while a lead suit exists proves a void.
      // (Specials are always legal, so they reveal nothing.)
      if (isSuitCard(p.card) && p.card.suit !== suit) {
        voids[p.playerIdx].add(suit);
      }
    }
  }

  // Hand sizes: round - cards each player has played this round.
  const playedCount = new Array(view.playerCount).fill(0);
  for (const t of view.completedTricks) for (const p of t.plays) playedCount[p.playerIdx]++;
  for (const p of view.currentTrick) playedCount[p.playerIdx]++;
  const handSizes = playedCount.map((n) => view.round - n);
  handSizes[view.myIdx] = view.myHand.length;

  return { unseen, voids, handSizes };
}

/**
 * Sample opponent hands consistent with void constraints (best effort —
 * falls back to unconstrained assignment if constraints can't be satisfied).
 * Returns hands[playerIdx]; my own seat gets my actual hand.
 */
export function determinize(view: BotView, k: Knowledge, rng: Rng): Card[][] {
  const hands: Card[][] = Array.from({ length: view.playerCount }, () => []);
  hands[view.myIdx] = view.myHand.slice();

  const seats: number[] = [];
  for (let i = 0; i < view.playerCount; i++) {
    if (i !== view.myIdx) for (let j = 0; j < k.handSizes[i]; j++) seats.push(i);
  }

  for (let attempt = 0; attempt < 12; attempt++) {
    const cards = shuffle(k.unseen, rng);
    const trial: Card[][] = Array.from({ length: view.playerCount }, () => []);
    const need = k.handSizes.slice();
    need[view.myIdx] = 0;
    let ok = true;

    // Greedy: place constrained cards (suited, someone void) first.
    const constrained = cards.filter(
      (c) => isSuitCard(c) && Array.from({ length: view.playerCount }, (_, i) => i).some((i) => k.voids[i].has((c as any).suit))
    );
    const free = cards.filter((c) => !constrained.includes(c));

    for (const c of [...constrained, ...free]) {
      const candidates: number[] = [];
      for (let i = 0; i < view.playerCount; i++) {
        if (i === view.myIdx || need[i] <= 0) continue;
        if (isSuitCard(c) && k.voids[i].has(c.suit)) continue;
        candidates.push(i);
      }
      if (candidates.length === 0) {
        ok = false;
        break;
      }
      // Prefer the seat with most remaining need to avoid dead-ends.
      candidates.sort((a, b) => need[b] - need[a]);
      const topNeed = need[candidates[0]];
      const top = candidates.filter((i) => need[i] === topNeed);
      const seat = top[Math.floor(rng() * top.length)];
      trial[seat].push(c);
      need[seat]--;
    }
    if (ok && need.every((n) => n === 0)) {
      for (let i = 0; i < view.playerCount; i++) if (i !== view.myIdx) hands[i] = trial[i];
      return hands;
    }
  }

  // Fallback: ignore void constraints.
  const cards = shuffle(k.unseen, rng);
  let cursor = 0;
  for (let i = 0; i < view.playerCount; i++) {
    if (i === view.myIdx) continue;
    hands[i] = cards.slice(cursor, cursor + k.handSizes[i]);
    cursor += k.handSizes[i];
  }
  return hands;
}
