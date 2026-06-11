import { mulberry32, randomSeed } from '../rng';
import { easyPlay, enumerateMoves, heuristicBid, heuristicPlay } from './heuristic';
import { ismctsBid, ismctsPlay } from './ismcts';
import { Bot, BotView, Difficulty, PlayDecision } from './types';

function tricksLeftOf(view: BotView): number {
  return view.myHand.length + (view.currentTrick.length > 0 ? 1 : 0);
}

export function createBot(difficulty: Difficulty, seed?: number): Bot {
  const rng = mulberry32(seed ?? randomSeed());

  if (difficulty === 'easy') {
    return {
      difficulty,
      decideBid(view) {
        return heuristicBid(view.myHand, view.round, view.playerCount, rng, 1.2);
      },
      decidePlay(view) {
        const m = easyPlay({
          hand: view.myHand,
          trick: view.currentTrick,
          myIdx: view.myIdx,
          playerCount: view.playerCount,
          bid: view.bids[view.myIdx] ?? 0,
          tricksWon: view.tricksWon[view.myIdx],
          tricksLeft: tricksLeftOf(view),
          rng,
        });
        return { cardId: m.card.id, tigressAs: m.tigressAs };
      },
    };
  }

  if (difficulty === 'medium') {
    return {
      difficulty,
      decideBid(view) {
        return heuristicBid(view.myHand, view.round, view.playerCount, rng, 0.25);
      },
      decidePlay(view) {
        const m = heuristicPlay({
          hand: view.myHand,
          trick: view.currentTrick,
          myIdx: view.myIdx,
          playerCount: view.playerCount,
          bid: view.bids[view.myIdx] ?? 0,
          tricksWon: view.tricksWon[view.myIdx],
          tricksLeft: tricksLeftOf(view),
          rng,
        });
        return { cardId: m.card.id, tigressAs: m.tigressAs };
      },
    };
  }

  // hard
  return {
    difficulty,
    decideBid(view) {
      return ismctsBid(view, 400, Math.floor(rng() * 2 ** 31));
    },
    decidePlay(view): PlayDecision {
      const moves = enumerateMoves(view.myHand, view.currentTrick);
      if (moves.length === 1) return { cardId: moves[0].card.id, tigressAs: moves[0].tigressAs };
      // Scale effort with decision complexity; cap to keep latency reasonable.
      const iterations = Math.min(4000, 600 + moves.length * 350 + view.round * 150);
      return ismctsPlay(view, { iterations, seed: Math.floor(rng() * 2 ** 31) });
    },
  };
}

export type { Bot, BotView, Difficulty, PlayDecision } from './types';
