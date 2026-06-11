import { Card, DeckOptions, TigressChoice } from '../cards';
import { CompletedTrick } from '../game';
import { PlayedCard } from '../trick';

/** Everything a bot is allowed to know, from its own seat. */
export interface BotView {
  playerCount: number;
  round: number;
  myIdx: number;
  myHand: Card[];
  /** bids of all players; during bidding others may be null */
  bids: Array<number | null>;
  tricksWon: number[];
  /** bonuses collected so far this round, per player */
  bonus: number[];
  currentTrick: PlayedCard[];
  completedTricks: CompletedTrick[];
  leaderIdx: number;
  deckOptions: DeckOptions;
  scores: number[];
}

export interface PlayDecision {
  cardId: string;
  tigressAs?: TigressChoice;
}

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Bot {
  difficulty: Difficulty;
  decideBid(view: BotView): number;
  decidePlay(view: BotView): PlayDecision;
}
