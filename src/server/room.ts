// Room: lobby + running game, server-authoritative. Bots are driven here.

import { DeckOptions } from '../shared/cards';
import {
  allBid,
  GameState,
  legalPlaysFor,
  newGame,
  placeBid,
  playCard,
  PlayOutcome,
  startNextRound,
  winners,
} from '../shared/game';
import { createBot } from '../shared/bots/index';
import { Bot, Difficulty } from '../shared/bots/types';
import { botViewOf } from '../shared/bots/runner';
import { LobbyPlayer, PlayerGameView, RoomView } from '../shared/protocol';
import { TigressChoice } from '../shared/cards';

export interface RoomPlayer extends LobbyPlayer {
  bot: Bot | null;
}

export type RoomEvent =
  | { type: 'update' }
  | { type: 'trick' }
  | { type: 'roundEnd' }
  | { type: 'gameEnd' };

/** SK_FAST=1 strips the human-feeling pacing delays (used by automated tests). */
const FAST = process.env.SK_FAST === '1';

const BOT_NAMES: Record<Difficulty, string[]> = {
  easy: ['Deckhand Dan', 'Swabbie Sue', 'Cabin Boy Cole', 'Barnacle Bob'],
  medium: ['Bosun Bria', 'Gunner Gus', 'Quartermaster Quinn', 'Navigator Nell'],
  hard: ['Captain Vex', 'Admiral Mor', 'Dread Queen Ash', 'Blackheart Bill'],
};

export class Room {
  code: string;
  hostId: string;
  players: RoomPlayer[] = [];
  game: GameState | null = null;
  deckOptions: DeckOptions = {};
  /** notify server layer that state changed (broadcast views) */
  onEvent: (ev: RoomEvent) => void = () => {};
  private botTimer: ReturnType<typeof setTimeout> | null = null;
  private botSeq = 0;
  lastActivity = Date.now();

  constructor(code: string, hostId: string) {
    this.code = code;
    this.hostId = hostId;
  }

  touch() {
    this.lastActivity = Date.now();
  }

  addHuman(id: string, name: string): RoomPlayer | string {
    if (this.game) {
      const existing = this.players.find((p) => p.id === id);
      if (existing) {
        existing.connected = true;
        return existing; // reconnection
      }
      return 'Game already started';
    }
    const existing = this.players.find((p) => p.id === id);
    if (existing) {
      existing.connected = true;
      existing.name = name;
      return existing;
    }
    if (this.players.length >= 8) return 'Room is full';
    const p: RoomPlayer = { id, name, isBot: false, connected: true, seat: this.players.length, bot: null };
    this.players.push(p);
    return p;
  }

  addBot(difficulty: Difficulty): RoomPlayer | string {
    if (this.game) return 'Game already started';
    if (this.players.length >= 8) return 'Room is full';
    const names = BOT_NAMES[difficulty];
    const used = new Set(this.players.map((p) => p.name));
    const name = names.find((n) => !used.has(n)) ?? `${difficulty} bot ${++this.botSeq}`;
    const p: RoomPlayer = {
      id: `bot-${this.code}-${this.botSeq++}-${Math.floor(Math.random() * 1e6)}`,
      name,
      isBot: true,
      difficulty,
      connected: true,
      seat: this.players.length,
      bot: createBot(difficulty),
    };
    this.players.push(p);
    return p;
  }

  removePlayer(id: string) {
    if (this.game) {
      const p = this.players.find((x) => x.id === id);
      if (p && !p.isBot) p.connected = false;
      return;
    }
    this.players = this.players.filter((p) => p.id !== id);
    this.players.forEach((p, i) => (p.seat = i));
    if (!this.players.some((p) => p.id === this.hostId)) {
      const firstHuman = this.players.find((p) => !p.isBot);
      if (firstHuman) this.hostId = firstHuman.id;
    }
  }

  get started(): boolean {
    return this.game !== null;
  }

  isEmpty(): boolean {
    return !this.players.some((p) => !p.isBot && p.connected);
  }

  roomView(): RoomView {
    return {
      code: this.code,
      hostId: this.hostId,
      players: this.players.map(({ bot, ...rest }) => rest),
      started: this.started,
      deckOptions: this.deckOptions,
    };
  }

  startGame(): string | null {
    if (this.game) return 'Already started';
    if (this.players.length < 2) return 'Need at least 2 players';
    this.game = newGame({ playerCount: this.players.length, deck: this.deckOptions });
    this.scheduleBots();
    return null;
  }

  playAgain(): string | null {
    if (!this.game || this.game.phase !== 'gameEnd') return 'Game not over';
    this.game = newGame({ playerCount: this.players.length, deck: this.deckOptions });
    this.scheduleBots();
    return null;
  }

  viewFor(playerIdx: number): PlayerGameView {
    const g = this.game!;
    const bidsRevealed = g.phase !== 'bidding';
    return {
      phase: g.phase,
      round: g.round,
      maxRound: g.config.maxRound,
      myIdx: playerIdx,
      myHand: g.players[playerIdx]?.hand ?? [],
      myBid: g.players[playerIdx]?.bid ?? null,
      bidsRevealed,
      bids: bidsRevealed ? g.players.map((p) => p.bid) : g.players.map(() => null),
      hasBid: g.players.map((p) => p.bid !== null),
      handCounts: g.players.map((p) => p.hand.length),
      tricksWon: g.players.map((p) => p.tricksWon),
      bonus: g.players.map((p) => p.bonus),
      scores: g.scores,
      currentTrick: g.currentTrick,
      lastTrick: g.completedTricks.length > 0 ? g.completedTricks[g.completedTricks.length - 1] : null,
      trickNumber: g.completedTricks.length + 1,
      leaderIdx: g.leaderIdx,
      turnIdx: g.turnIdx,
      dealerIdx: g.dealerIdx,
      legalCardIds: g.phase === 'playing' ? legalPlaysFor(g, playerIdx).map((c) => c.id) : [],
      lastRoundSummary: g.lastRoundSummary,
      history: g.history,
      players: this.players.map(({ bot, ...rest }) => rest),
      winnerIdxs: g.phase === 'gameEnd' ? winners(g) : null,
    };
  }

  humanBid(playerId: string, bid: number): string | null {
    const g = this.game;
    if (!g || g.phase !== 'bidding') return 'Not bidding now';
    const idx = this.players.findIndex((p) => p.id === playerId);
    if (idx < 0) return 'Not in game';
    if (g.players[idx].bid !== null) return 'Already bid';
    try {
      placeBid(g, idx, bid);
    } catch (e: any) {
      return e.message;
    }
    this.onEvent({ type: 'update' });
    this.scheduleBots();
    return null;
  }

  humanPlay(playerId: string, cardId: string, tigressAs?: TigressChoice): string | null {
    const g = this.game;
    if (!g || g.phase !== 'playing') return 'Not playing now';
    const idx = this.players.findIndex((p) => p.id === playerId);
    if (idx < 0 || g.turnIdx !== idx) return 'Not your turn';
    let outcome: PlayOutcome;
    try {
      outcome = playCard(g, idx, cardId, tigressAs);
    } catch (e: any) {
      return e.message;
    }
    this.afterPlay(outcome);
    return null;
  }

  nextRound(playerId: string): string | null {
    const g = this.game;
    if (!g || g.phase !== 'roundEnd') return 'Round not over';
    if (playerId !== this.hostId) return 'Only the host can continue';
    startNextRound(g);
    this.onEvent({ type: 'update' });
    this.scheduleBots();
    return null;
  }

  private afterPlay(outcome: PlayOutcome) {
    if (outcome.gameComplete) {
      this.onEvent({ type: 'gameEnd' });
      return;
    }
    if (outcome.roundComplete) {
      this.onEvent({ type: 'roundEnd' });
      this.scheduleBots(); // arms the round-end auto-advance fallback
      return;
    }
    if (outcome.trickComplete) {
      this.onEvent({ type: 'trick' });
    } else {
      this.onEvent({ type: 'update' });
    }
    this.scheduleBots(outcome.trickComplete ? 2300 : undefined);
  }

  /** Drive bots: bidding (all at once after a beat) and playing (turn by turn). */
  scheduleBots(extraDelay?: number) {
    if (this.botTimer) {
      clearTimeout(this.botTimer);
      this.botTimer = null;
    }
    const g = this.game;
    if (!g) return;

    if (g.phase === 'bidding') {
      const pendingBots = this.players.filter((p, i) => p.isBot && g.players[i].bid === null);
      if (pendingBots.length === 0) return;
      this.botTimer = setTimeout(() => {
        for (let i = 0; i < this.players.length; i++) {
          const p = this.players[i];
          if (p.isBot && g.players[i].bid === null && p.bot) {
            placeBid(g, i, p.bot.decideBid(botViewOf(g, i)));
          }
        }
        this.onEvent({ type: 'update' });
        this.scheduleBots();
      }, FAST ? 10 : (extraDelay ?? 600));
      return;
    }

    if (g.phase === 'playing') {
      const idx = g.turnIdx;
      const p = this.players[idx];
      if (!p?.isBot || !p.bot) return;
      // Human-feeling pacing: small thinking delay.
      const delay = FAST ? 5 : (extraDelay ?? 0) + 700 + Math.random() * 900;
      this.botTimer = setTimeout(() => {
        const g2 = this.game;
        if (!g2 || g2.phase !== 'playing' || g2.turnIdx !== idx) return;
        const d = p.bot!.decidePlay(botViewOf(g2, idx));
        let outcome: PlayOutcome;
        try {
          outcome = playCard(g2, idx, d.cardId, d.tigressAs);
        } catch {
          // Defensive: if the bot somehow chose an illegal card, play first legal.
          const legal = legalPlaysFor(g2, idx);
          outcome = playCard(g2, idx, legal[0].id, legal[0].kind === 'special' && legal[0].special === 'tigress' ? 'escape' : undefined);
        }
        this.afterPlay(outcome);
      }, delay);
      return;
    }

    if (g.phase === 'roundEnd') {
      // Humans advance via the host's button; auto-advance after a generous
      // pause as a fallback so nobody is ever stuck.
      this.botTimer = setTimeout(() => {
        const g2 = this.game;
        if (g2 && g2.phase === 'roundEnd') {
          startNextRound(g2);
          this.onEvent({ type: 'update' });
          this.scheduleBots();
        }
      }, FAST ? 200 : 30000);
    }
  }

  dispose() {
    if (this.botTimer) clearTimeout(this.botTimer);
  }
}
