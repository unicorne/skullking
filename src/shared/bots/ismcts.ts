// Hard bot: Information Set Monte Carlo Tree Search (single-observer ISMCTS
// with root determinization) + Monte Carlo simulation bidding.
//
// Each iteration samples a determinization of hidden hands consistent with
// observed evidence (voids, played cards), then runs one UCT iteration through
// a shared tree whose nodes aggregate statistics across determinizations.
// Rewards are per-player round scores, so opponent nodes maximize their own
// score (max^n search). Rollouts use the medium heuristic policy.

import { mulberry32, Rng } from '../rng';
import { BotView, PlayDecision } from './types';
import { deriveKnowledge, determinize } from './knowledge';
import { enumerateMoves, heuristicBid, heuristicPlay, PolicyMove } from './heuristic';
import { cloneSim, rolloutToEnd, simDone, simScores, simStep, SimState, tricksLeft } from './simulate';

interface Node {
  children: Map<string, Node>;
  visits: number;
  /** cumulative normalized reward per player */
  rewards: number[];
  /** how many times this node was AVAILABLE during selection (for ISMCTS UCB) */
  availability: number;
  actingPlayer: number;
}

function moveKey(m: PolicyMove): string {
  return m.tigressAs ? `${m.card.id}:${m.tigressAs}` : m.card.id;
}

function newNode(playerCount: number, actingPlayer: number): Node {
  return { children: new Map(), visits: 0, rewards: new Array(playerCount).fill(0), availability: 0, actingPlayer };
}

/** Normalize a round score (-100..240ish) to roughly [0,1]. */
function norm(score: number): number {
  return 1 / (1 + Math.exp(-score / 60));
}

const EXPLORATION = 0.9;

export interface IsmctsOptions {
  iterations: number;
  seed?: number;
}

export function ismctsPlay(view: BotView, opts: IsmctsOptions): PlayDecision {
  const rng = mulberry32(opts.seed ?? Math.floor(Math.random() * 2 ** 31));
  const k = deriveKnowledge(view);
  const myMoves = enumerateMoves(view.myHand, view.currentTrick);
  if (myMoves.length === 1) return { cardId: myMoves[0].card.id, tigressAs: myMoves[0].tigressAs };

  const root = newNode(view.playerCount, view.myIdx);
  const bids = view.bids.map((b) => b ?? 0);

  for (let iter = 0; iter < opts.iterations; iter++) {
    const hands = determinize(view, k, rng);
    const sim: SimState = {
      hands,
      bids,
      tricksWon: view.tricksWon.slice(),
      bonus: view.bonus.slice(),
      trick: view.currentTrick.slice(),
      turnIdx: view.myIdx,
      playerCount: view.playerCount,
      round: view.round,
    };

    // --- Selection / expansion ---
    const path: Node[] = [root];
    let node = root;
    let expanded = false;
    let guard = 0;
    while (!simDone(sim) && !expanded && guard++ < 200) {
      const acting = sim.turnIdx;
      const moves = enumerateMoves(sim.hands[acting], sim.trick);
      if (moves.length === 0) break;

      // Update availability for legal children in THIS determinization.
      const legalKeys: string[] = [];
      for (const m of moves) {
        const key = moveKey(m);
        legalKeys.push(key);
        let child = node.children.get(key);
        if (child) child.availability++;
      }

      const unexplored = moves.filter((m) => !node.children.has(moveKey(m)));
      let chosen: PolicyMove;
      if (unexplored.length > 0) {
        chosen = unexplored[Math.floor(rng() * unexplored.length)];
        const child = newNode(view.playerCount, acting);
        child.availability = 1;
        node.children.set(moveKey(chosen), child);
        path.push(child);
        node = child;
        expanded = true;
      } else {
        // UCB1 over available children, from the acting player's perspective.
        let best: PolicyMove = moves[0];
        let bestVal = -Infinity;
        for (const m of moves) {
          const ch = node.children.get(moveKey(m))!;
          const exploit = ch.rewards[acting] / Math.max(1, ch.visits);
          const explore = EXPLORATION * Math.sqrt(Math.log(Math.max(2, ch.availability)) / Math.max(1, ch.visits));
          const v = exploit + explore;
          if (v > bestVal) {
            bestVal = v;
            best = m;
          }
        }
        chosen = best;
        const child = node.children.get(moveKey(chosen))!;
        path.push(child);
        node = child;
      }
      simStep(sim, chosen);
    }

    // --- Rollout ---
    rolloutToEnd(sim, rng);

    // --- Backpropagation ---
    const scores = simScores(sim);
    const rewards = scores.map(norm);
    for (const n of path) {
      n.visits++;
      for (let i = 0; i < view.playerCount; i++) n.rewards[i] += rewards[i];
    }
  }

  // Pick the most-visited root move.
  let best: PolicyMove | null = null;
  let bestVisits = -1;
  for (const m of myMoves) {
    const ch = root.children.get(moveKey(m));
    const v = ch ? ch.visits : 0;
    if (v > bestVisits) {
      bestVisits = v;
      best = m;
    }
  }
  const chosen = best ?? myMoves[0];
  return { cardId: chosen.card.id, tigressAs: chosen.tigressAs };
}

/**
 * Monte Carlo bidding: sample determinizations, simulate the round with
 * heuristic play for everyone, record (tricksTaken, bonus) for my seat, then
 * pick the bid with the best expected score over the empirical distribution.
 */
export function ismctsBid(view: BotView, samples: number, seed?: number): number {
  const rng = mulberry32(seed ?? Math.floor(Math.random() * 2 ** 31));
  const k = deriveKnowledge(view);
  const baseline = heuristicBid(view.myHand, view.round, view.playerCount, rng);

  const outcomes: Array<{ tricks: number; bonus: number }> = [];
  for (let s = 0; s < samples; s++) {
    const hands = determinize(view, k, rng);
    // Opponents bid heuristically from their sampled hands; I play toward my baseline.
    const bids: number[] = [];
    for (let i = 0; i < view.playerCount; i++) {
      bids.push(i === view.myIdx ? baseline : heuristicBid(hands[i], view.round, view.playerCount, rng, 0.5));
    }
    const sim: SimState = {
      hands,
      bids,
      tricksWon: new Array(view.playerCount).fill(0),
      bonus: new Array(view.playerCount).fill(0),
      trick: [],
      turnIdx: view.leaderIdx,
      playerCount: view.playerCount,
      round: view.round,
    };
    rolloutToEnd(sim, rng);
    outcomes.push({ tricks: sim.tricksWon[view.myIdx], bonus: sim.bonus[view.myIdx] });
  }

  let bestBid = baseline;
  let bestEv = -Infinity;
  for (let b = 0; b <= view.round; b++) {
    let ev = 0;
    for (const o of outcomes) {
      // Score as if I had bid b and the round unfolded like this sample.
      const base =
        b === 0
          ? o.tricks === 0
            ? 10 * view.round
            : -10 * view.round
          : o.tricks === b
            ? 20 * b + o.bonus
            : -10 * Math.abs(o.tricks - b);
      ev += base;
    }
    ev /= outcomes.length;
    if (ev > bestEv) {
      bestEv = ev;
      bestBid = b;
    }
  }
  return bestBid;
}
