// Socket.IO protocol: events and the redacted per-player view of a game.

import { Card, DeckOptions, TigressChoice } from './cards';
import { CompletedTrick, Phase, RoundSummaryEntry } from './game';
import { PlayedCard } from './trick';
import { Difficulty } from './bots/types';

export interface LobbyPlayer {
  id: string; // stable player id (token-derived)
  name: string;
  isBot: boolean;
  difficulty?: Difficulty;
  connected: boolean;
  seat: number;
}

export interface RoomView {
  code: string;
  hostId: string;
  players: LobbyPlayer[];
  started: boolean;
  deckOptions: DeckOptions;
}

/** Game state as seen by one player (hands of others redacted to counts). */
export interface PlayerGameView {
  phase: Phase;
  round: number;
  maxRound: number;
  myIdx: number;
  myHand: Card[];
  myBid: number | null;
  /** during bidding: only reveal who has bid, not the value */
  bidsRevealed: boolean;
  bids: Array<number | null>;
  hasBid: boolean[];
  handCounts: number[];
  tricksWon: number[];
  bonus: number[];
  scores: number[];
  currentTrick: PlayedCard[];
  lastTrick: CompletedTrick | null;
  trickNumber: number;
  leaderIdx: number;
  turnIdx: number;
  dealerIdx: number;
  legalCardIds: string[];
  lastRoundSummary: RoundSummaryEntry[] | null;
  history: RoundSummaryEntry[][];
  players: LobbyPlayer[];
  winnerIdxs: number[] | null;
}

export interface ServerToClientEvents {
  roomUpdate: (room: RoomView) => void;
  gameUpdate: (view: PlayerGameView) => void;
  trickResolved: (trick: CompletedTrick, view: PlayerGameView) => void;
  roundEnded: (summary: RoundSummaryEntry[], view: PlayerGameView) => void;
  gameEnded: (view: PlayerGameView) => void;
  errorMsg: (msg: string) => void;
}

export interface ClientToServerEvents {
  createRoom: (
    name: string,
    token: string,
    deckOptions: DeckOptions,
    cb: (res: { ok: true; code: string } | { ok: false; error: string }) => void
  ) => void;
  joinRoom: (
    code: string,
    name: string,
    token: string,
    cb: (res: { ok: true } | { ok: false; error: string }) => void
  ) => void;
  leaveRoom: () => void;
  addBot: (difficulty: Difficulty) => void;
  removeBot: (botId: string) => void;
  setDeckOptions: (opts: DeckOptions) => void;
  startGame: () => void;
  placeBid: (bid: number) => void;
  playCard: (cardId: string, tigressAs?: TigressChoice) => void;
  nextRound: () => void;
  playAgain: () => void;
}
