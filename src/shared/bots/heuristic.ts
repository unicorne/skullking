// Heuristic bidding and play. Used directly by Easy/Medium bots and as the
// rollout policy inside the Hard bot's ISMCTS.

import { Card, isSpecial, isSuitCard, TigressChoice } from '../cards';
import { Rng } from '../rng';
import { legalPlays, PlayedCard, resolveTrick } from '../trick';

/** Rough a-priori chance this card wins a trick, used for bidding. */
export function cardWinEstimate(c: Card, round: number, playerCount: number): number {
  if (c.kind === 'special') {
    switch (c.special) {
      case 'skullking':
        return 0.92;
      case 'pirate':
        return 0.75;
      case 'tigress':
        return 0.7; // flexible: can be pirate when needed
      case 'mermaid':
        return 0.55;
      case 'escape':
      case 'loot':
        return 0;
      case 'kraken':
      case 'whale':
        return 0.05;
    }
  }
  const rank = c.rank;
  if (c.suit === 'black') {
    // Trump: high blacks very strong.
    if (rank === 14) return 0.85;
    if (rank >= 12) return 0.7;
    if (rank >= 9) return 0.45;
    if (rank >= 6) return 0.25;
    return 0.1;
  }
  // Standard suits: only high ranks tend to win, less so in big rounds with more trumping.
  const sizeFactor = Math.max(0.45, 1 - 0.05 * (round - 1)) * (playerCount <= 3 ? 1.15 : playerCount >= 6 ? 0.85 : 1);
  if (rank === 14) return 0.55 * sizeFactor;
  if (rank === 13) return 0.4 * sizeFactor;
  if (rank === 12) return 0.28 * sizeFactor;
  if (rank >= 10) return 0.15 * sizeFactor;
  return 0.03;
}

export function heuristicBid(hand: Card[], round: number, playerCount: number, rng: Rng, noise = 0): number {
  let expected = 0;
  for (const c of hand) expected += cardWinEstimate(c, round, playerCount);
  let bid = Math.round(expected + (noise > 0 ? (rng() - 0.5) * 2 * noise : 0));
  bid = Math.max(0, Math.min(round, bid));
  return bid;
}

/** Disposal order value: how much we'd rather KEEP the card (higher = keep). */
function keepValue(c: Card): number {
  if (c.kind === 'special') {
    switch (c.special) {
      case 'skullking':
        return 100;
      case 'pirate':
        return 80;
      case 'tigress':
        return 85;
      case 'mermaid':
        return 60;
      case 'escape':
      case 'loot':
        return 5;
      case 'kraken':
        return 8;
      case 'whale':
        return 8;
    }
  }
  return c.suit === 'black' ? 20 + c.rank * 2 : c.rank;
}

export interface PolicyInput {
  hand: Card[];
  trick: PlayedCard[];
  myIdx: number;
  playerCount: number;
  bid: number;
  tricksWon: number;
  tricksLeft: number; // including current trick
  rng: Rng;
}

export interface PolicyMove {
  card: Card;
  tigressAs?: TigressChoice;
}

/** Enumerate distinct moves (tigress expands to two). */
export function enumerateMoves(hand: Card[], trick: PlayedCard[]): PolicyMove[] {
  const legal = legalPlays(hand, trick);
  const moves: PolicyMove[] = [];
  for (const c of legal) {
    if (isSpecial(c, 'tigress')) {
      moves.push({ card: c, tigressAs: 'pirate' });
      moves.push({ card: c, tigressAs: 'escape' });
    } else {
      moves.push({ card: c });
    }
  }
  return moves;
}

/** Would this move currently win the trick if no one else played stronger? */
function currentlyWins(trick: PlayedCard[], myIdx: number, move: PolicyMove): boolean {
  const plays = [...trick, { playerIdx: myIdx, card: move.card, tigressAs: move.tigressAs }];
  const r = resolveTrick(plays);
  return !r.destroyed && plays[r.winnerPlayIdx].playerIdx === myIdx;
}

/**
 * Medium-strength play policy:
 *  - decide whether we still need tricks (tricksWon < bid)
 *  - if we need: play the cheapest currently-winning card, else dump cheapest
 *  - if we don't: play the strongest card that does NOT currently win; if forced, win big
 */
export function heuristicPlay(inp: PolicyInput): PolicyMove {
  const moves = enumerateMoves(inp.hand, inp.trick);
  if (moves.length === 1) return moves[0];

  const need = inp.bid - inp.tricksWon; // >0 want wins, <=0 avoid
  const isLast = inp.trick.length === inp.playerCount - 1;
  const winning = moves.filter((m) => currentlyWins(inp.trick, inp.myIdx, m));
  const losing = moves.filter((m) => !winning.includes(m));
  const byKeepAsc = (a: PolicyMove, b: PolicyMove) => moveKeep(a) - moveKeep(b);
  const moveKeep = (m: PolicyMove) =>
    isSpecial(m.card, 'tigress') ? (m.tigressAs === 'pirate' ? 85 : 5) : keepValue(m.card);

  if (need > 0) {
    // Want this trick (more urgent when few tricks remain).
    const urgency = need >= inp.tricksLeft;
    if (winning.length > 0) {
      const sorted = winning.slice().sort(byKeepAsc);
      if (isLast) return sorted[0]; // cheapest guaranteed winner
      // Not last: prefer a robust winner. With high urgency pick strongest, else mid.
      return urgency ? sorted[sorted.length - 1] : sorted[Math.floor((sorted.length - 1) * 0.6)];
    }
    // Can't win: dump the least valuable card.
    return losing.slice().sort(byKeepAsc)[0];
  }

  // Avoid winning (made bid already, or bid zero).
  if (losing.length > 0) {
    // Dump the most dangerous (highest keep-value) card that still loses.
    const sorted = losing.slice().sort(byKeepAsc);
    return sorted[sorted.length - 1];
  }
  // Forced to win: win with the strongest to burn it.
  return winning.slice().sort(byKeepAsc)[winning.length - 1];
}

/** Easy policy: mostly random with slight follow of the heuristic. */
export function easyPlay(inp: PolicyInput): PolicyMove {
  const moves = enumerateMoves(inp.hand, inp.trick);
  if (inp.rng() < 0.4) return heuristicPlay(inp);
  return moves[Math.floor(inp.rng() * moves.length)];
}
