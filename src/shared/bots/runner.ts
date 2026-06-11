// Headless game runner: plays full games between bots. Used for benchmarks
// and integration tests.

import { GameState, newGame, placeBid, playCard, startNextRound, winners } from '../game';
import { Bot, BotView } from './types';

export function botViewOf(st: GameState, playerIdx: number): BotView {
  return {
    playerCount: st.config.playerCount,
    round: st.round,
    myIdx: playerIdx,
    myHand: st.players[playerIdx].hand,
    bids: st.players.map((p) => p.bid),
    tricksWon: st.players.map((p) => p.tricksWon),
    bonus: st.players.map((p) => p.bonus),
    currentTrick: st.currentTrick,
    completedTricks: st.completedTricks,
    leaderIdx: st.leaderIdx,
    deckOptions: st.config.deck,
    scores: st.scores,
  };
}

export interface GameRunResult {
  scores: number[];
  winnerIdxs: number[];
}

export function runGame(bots: Bot[], seed: number): GameRunResult {
  const st = newGame({ playerCount: bots.length, seed });
  let guard = 0;
  while (st.phase !== 'gameEnd' && guard++ < 20000) {
    if (st.phase === 'bidding') {
      for (let i = 0; i < bots.length; i++) {
        placeBid(st, i, bots[i].decideBid(botViewOf(st, i)));
      }
    } else if (st.phase === 'playing') {
      const p = st.turnIdx;
      const d = bots[p].decidePlay(botViewOf(st, p));
      playCard(st, p, d.cardId, d.tigressAs);
    } else if (st.phase === 'roundEnd') {
      startNextRound(st);
    }
  }
  return { scores: st.scores, winnerIdxs: winners(st) };
}
