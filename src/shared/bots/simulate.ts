// Fast in-round simulator used by Monte Carlo bidding and ISMCTS rollouts.

import { Card, TigressChoice } from '../cards';
import { Rng } from '../rng';
import { scoreRound } from '../scoring';
import { PlayedCard, resolveTrick, totalBonus, trickBonuses } from '../trick';
import { heuristicPlay, PolicyMove } from './heuristic';

export interface SimState {
  hands: Card[][];
  bids: number[];
  tricksWon: number[];
  bonus: number[];
  trick: PlayedCard[];
  turnIdx: number;
  playerCount: number;
  round: number;
}

export function cloneSim(s: SimState): SimState {
  return {
    hands: s.hands.map((h) => h.slice()),
    bids: s.bids.slice(),
    tricksWon: s.tricksWon.slice(),
    bonus: s.bonus.slice(),
    trick: s.trick.slice(),
    turnIdx: s.turnIdx,
    playerCount: s.playerCount,
    round: s.round,
  };
}

export function simDone(s: SimState): boolean {
  return s.hands.every((h) => h.length === 0) && s.trick.length === 0;
}

export function tricksLeft(s: SimState): number {
  return s.hands[s.turnIdx].length + (s.trick.length > 0 ? 1 : 0);
}

/** Apply a move for the player to act. Mutates state. */
export function simStep(s: SimState, move: PolicyMove): void {
  const p = s.turnIdx;
  s.hands[p] = s.hands[p].filter((c) => c.id !== move.card.id);
  s.trick.push({ playerIdx: p, card: move.card, tigressAs: move.tigressAs });
  if (s.trick.length < s.playerCount) {
    s.turnIdx = (s.turnIdx + 1) % s.playerCount;
    return;
  }
  const plays = s.trick;
  const r = resolveTrick(plays);
  if (!r.destroyed) {
    const w = plays[r.winnerPlayIdx].playerIdx;
    s.tricksWon[w]++;
    s.bonus[w] += totalBonus(trickBonuses(plays, r.winnerPlayIdx));
  }
  s.trick = [];
  s.turnIdx = r.nextLeaderPlayerIdx;
}

/** Play the round to the end with the heuristic policy. Mutates state. */
export function rolloutToEnd(s: SimState, rng: Rng): void {
  let guard = 0;
  while (!simDone(s) && guard++ < 200) {
    const p = s.turnIdx;
    const move = heuristicPlay({
      hand: s.hands[p],
      trick: s.trick,
      myIdx: p,
      playerCount: s.playerCount,
      bid: s.bids[p],
      tricksWon: s.tricksWon[p],
      tricksLeft: tricksLeft(s),
      rng,
    });
    simStep(s, move);
  }
}

/** Final round scores for all players. */
export function simScores(s: SimState): number[] {
  const out: number[] = [];
  for (let i = 0; i < s.playerCount; i++) {
    out.push(
      scoreRound({ bid: s.bids[i], tricksWon: s.tricksWon[i], cardsDealt: s.round, bonus: s.bonus[i] }).total
    );
  }
  return out;
}
