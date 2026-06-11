// End-to-end smoke test: spins up a socket.io client against a running server,
// creates a room with 3 bots, and plays a full game choosing random legal cards.
// Run: npx tsx scripts/e2e.ts

import { io, Socket } from 'socket.io-client';
import { ClientToServerEvents, PlayerGameView, ServerToClientEvents } from '../src/shared/protocol';

const URL = process.env.SK_URL ?? 'http://localhost:3001';
const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(URL);

let view: PlayerGameView | null = null;
let bidsPlaced = new Set<number>();
let done = false;

function act() {
  if (!view || done) return;
  if (view.phase === 'bidding' && view.myBid === null && !bidsPlaced.has(view.round)) {
    bidsPlaced.add(view.round);
    const bid = Math.floor(Math.random() * (view.round + 1));
    console.log(`[r${view.round}] bidding ${bid}`);
    socket.emit('placeBid', bid);
    return;
  }
  if (view.phase === 'playing' && view.turnIdx === view.myIdx && view.legalCardIds.length > 0) {
    const id = view.legalCardIds[Math.floor(Math.random() * view.legalCardIds.length)];
    const card = view.myHand.find((c) => c.id === id)!;
    const tig = card.kind === 'special' && card.special === 'tigress' ? (Math.random() < 0.5 ? 'pirate' : 'escape') : undefined;
    console.log(`[r${view.round} t${view.trickNumber}] playing ${id}${tig ? ` as ${tig}` : ''}`);
    socket.emit('playCard', id, tig as any);
    return;
  }
  if (view.phase === 'roundEnd') {
    console.log(`[r${view.round}] round end, advancing. scores=${view.scores.join(',')}`);
    socket.emit('nextRound');
    return;
  }
}

socket.on('connect', () => {
  console.log('connected', socket.id);
  socket.emit('createRoom', 'TestPirate', 'e2e-token', {}, (res) => {
    if (!res.ok) {
      console.error('createRoom failed', res);
      process.exit(1);
    }
    console.log('room', res.code);
    socket.emit('addBot', 'easy');
    socket.emit('addBot', 'medium');
    socket.emit('addBot', 'medium');
    setTimeout(() => socket.emit('startGame'), 300);
  });
});

socket.on('gameUpdate', (v) => {
  view = v;
  setTimeout(act, 30);
});

socket.on('trickResolved', (_t, v) => {
  view = v;
  setTimeout(act, 30);
});

socket.on('roundEnded', (_s, v) => {
  view = v;
  setTimeout(act, 100);
});

socket.on('gameEnded', (v) => {
  done = true;
  console.log('\nGAME OVER');
  console.log('final scores:', v.scores.map((s, i) => `${v.players[i].name}: ${s}`).join(' | '));
  console.log('winners:', v.winnerIdxs?.map((i) => v.players[i].name).join(', '));
  process.exit(0);
});

socket.on('errorMsg', (m) => console.error('SERVER ERROR:', m));

setInterval(() => act(), 1500); // safety: re-poke in case an event was missed

setTimeout(() => {
  console.error('TIMEOUT: game did not finish in 10 minutes');
  process.exit(1);
}, 10 * 60 * 1000);
