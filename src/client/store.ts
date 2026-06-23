// Client state: socket connection + zustand store.

import { io, Socket } from 'socket.io-client';
import { create } from 'zustand';
import { DeckOptions, TigressChoice } from '../shared/cards';
import { Difficulty } from '../shared/bots/types';
import {
  ClientToServerEvents,
  PlayerGameView,
  RoomView,
  ServerToClientEvents,
} from '../shared/protocol';
import { CompletedTrick, RoundSummaryEntry } from '../shared/game';
import { sfx } from './sounds';

export type Screen = 'home' | 'lobby' | 'game';

function getToken(): string {
  let t = localStorage.getItem('sk-token');
  if (!t) {
    t = `p-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
    localStorage.setItem('sk-token', t);
  }
  return t;
}

export const playerToken = getToken();

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io({
  autoConnect: true,
});

interface SkState {
  screen: Screen;
  room: RoomView | null;
  game: PlayerGameView | null;
  /** trick frozen on screen while we show the winner */
  resolvedTrick: CompletedTrick | null;
  roundSummary: RoundSummaryEntry[] | null;
  error: string | null;
  name: string;
  connected: boolean;
  setName: (n: string) => void;
  setError: (e: string | null) => void;
  createRoom: (deckOptions: DeckOptions) => Promise<string | null>;
  joinRoom: (code: string) => Promise<string | null>;
  leaveRoom: () => void;
  addBot: (d: Difficulty) => void;
  removeBot: (id: string) => void;
  setDeckOptions: (o: DeckOptions) => void;
  startGame: () => void;
  placeBid: (bid: number) => void;
  playCard: (cardId: string, tigressAs?: TigressChoice) => void;
  nextRound: () => void;
  playAgain: () => void;
  dismissRoundSummary: () => void;
  reopenRoundSummary: () => void;
}

export const useSk = create<SkState>((set, get) => {
  socket.on('connect', () => {
    set({ connected: true });
    // Phones lock screens and reload tabs: silently rejoin the last room.
    const code = localStorage.getItem('sk-room');
    if (code && get().screen === 'home') {
      socket.emit('joinRoom', code, get().name || 'Pirate', playerToken, (res) => {
        if (!res.ok) localStorage.removeItem('sk-room');
      });
    }
  });
  socket.on('disconnect', () => set({ connected: false }));

  socket.on('roomUpdate', (room) => {
    const cur = get();
    set({ room });
    if (!room.started && cur.screen !== 'lobby') set({ screen: 'lobby', game: null, roundSummary: null });
  });

  socket.on('gameUpdate', (game) => {
    // A new bidding phase means the round summary is stale — drop it. Also
    // clear any lingering resolvedTrick (can survive if next-round/play-again
    // is clicked before the 2800ms display timer fires). If we (re)joined
    // mid round-end, restore the summary from the view.
    const patch: Partial<SkState> = { game, screen: 'game' };
    if (game.phase === 'bidding') {
      patch.roundSummary = null;
      patch.resolvedTrick = null;
    }
    else if (game.phase === 'roundEnd' && !get().roundSummary && game.lastRoundSummary)
      patch.roundSummary = game.lastRoundSummary;
    const prev = get().game;
    set(patch);
    // "Your turn" chime on the transition into our turn.
    if (
      game.phase === 'playing' &&
      game.turnIdx === game.myIdx &&
      (prev?.turnIdx !== game.turnIdx || prev?.phase !== 'playing')
    ) {
      sfx.turn();
    }
  });

  socket.on('trickResolved', (trick, game) => {
    // Freeze the completed trick so players see all cards + winner, then clear.
    if (trick.result.destroyed) sfx.beast();
    else sfx.trick();
    set({ resolvedTrick: trick, game, screen: 'game' });
    setTimeout(() => {
      const cur = get();
      if (cur.resolvedTrick === trick) set({ resolvedTrick: null });
    }, 2100);
  });

  socket.on('roundEnded', (summary, game) => {
    // Freeze the round's final trick so everyone sees who took it, THEN summary.
    if (game.lastTrick?.result.destroyed) sfx.beast();
    else sfx.trick();
    set({ resolvedTrick: game.lastTrick, game, screen: 'game' });
    setTimeout(() => {
      sfx.round();
      set({ resolvedTrick: null, roundSummary: summary });
    }, 2800);
  });

  socket.on('gameEnded', (game) => {
    // Same for the very last trick of the game before the podium.
    if (game.lastTrick) sfx.trick();
    set({ game, screen: 'game', roundSummary: null, resolvedTrick: game.lastTrick });
    setTimeout(() => {
      sfx.fanfare();
      set({ resolvedTrick: null });
    }, 2800);
  });

  socket.on('errorMsg', (msg) => set({ error: msg }));

  return {
    screen: 'home',
    room: null,
    game: null,
    resolvedTrick: null,
    roundSummary: null,
    error: null,
    name: localStorage.getItem('sk-name') ?? '',
    connected: false,

    setName: (n) => {
      localStorage.setItem('sk-name', n);
      set({ name: n });
    },
    setError: (e) => set({ error: e }),

    createRoom: (deckOptions) =>
      new Promise((resolve) => {
        socket.emit('createRoom', get().name, playerToken, deckOptions, (res) => {
          if (res.ok) {
            localStorage.setItem('sk-room', res.code);
            set({ screen: 'lobby' });
            resolve(null);
          } else resolve(res.error);
        });
      }),

    joinRoom: (code) =>
      new Promise((resolve) => {
        socket.emit('joinRoom', code, get().name, playerToken, (res) => {
          if (res.ok) {
            localStorage.setItem('sk-room', code);
            set({ screen: 'lobby' });
            resolve(null);
          } else resolve(res.error);
        });
      }),

    leaveRoom: () => {
      localStorage.removeItem('sk-room');
      socket.emit('leaveRoom');
      set({ screen: 'home', room: null, game: null, roundSummary: null, resolvedTrick: null });
    },

    addBot: (d) => socket.emit('addBot', d),
    removeBot: (id) => socket.emit('removeBot', id),
    setDeckOptions: (o) => socket.emit('setDeckOptions', o),
    startGame: () => socket.emit('startGame'),
    placeBid: (bid) => {
      sfx.bid();
      socket.emit('placeBid', bid);
    },
    playCard: (cardId, tigressAs) => {
      sfx.play();
      socket.emit('playCard', cardId, tigressAs);
    },
    nextRound: () => socket.emit('nextRound'),
    playAgain: () => socket.emit('playAgain'),
    dismissRoundSummary: () => set({ roundSummary: null }),
    reopenRoundSummary: () => {
      const g = get().game;
      if (g?.lastRoundSummary) set({ roundSummary: g.lastRoundSummary });
    },
  };
});
