// Skull King server: Express static hosting + Socket.IO rooms.

import express from 'express';
import { createServer } from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server, Socket } from 'socket.io';
import { ClientToServerEvents, ServerToClientEvents } from '../shared/protocol';
import { Room } from './room';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = parseInt(process.env.PORT ?? '3001', 10);

const app = express();
const httpServer = createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: { origin: true },
});

const rooms = new Map<string, Room>();

function genCode(): string {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  return rooms.has(code) ? genCode() : code;
}

interface SocketData {
  playerId: string | null;
  roomCode: string | null;
}

type Sock = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;

function broadcastRoom(room: Room) {
  io.to(`room:${room.code}`).emit('roomUpdate', room.roomView());
}

function broadcastGame(room: Room) {
  if (!room.game) return;
  for (const p of room.players) {
    if (p.isBot) continue;
    io.to(`player:${room.code}:${p.id}`).emit('gameUpdate', room.viewFor(p.seat));
  }
}

function wireRoom(room: Room) {
  room.onEvent = (ev) => {
    room.touch();
    if (!room.game) return;
    if (ev.type === 'trick') {
      const trick = room.game.completedTricks[room.game.completedTricks.length - 1];
      for (const p of room.players) {
        if (p.isBot) continue;
        io.to(`player:${room.code}:${p.id}`).emit('trickResolved', trick, room.viewFor(p.seat));
      }
    } else if (ev.type === 'roundEnd') {
      for (const p of room.players) {
        if (p.isBot) continue;
        io.to(`player:${room.code}:${p.id}`).emit('roundEnded', room.game.lastRoundSummary!, room.viewFor(p.seat));
      }
    } else if (ev.type === 'gameEnd') {
      for (const p of room.players) {
        if (p.isBot) continue;
        io.to(`player:${room.code}:${p.id}`).emit('gameEnded', room.viewFor(p.seat));
      }
    } else {
      broadcastGame(room);
    }
  };
}

io.on('connection', (socket: Sock) => {
  socket.data.playerId = null;
  socket.data.roomCode = null;

  const currentRoom = (): Room | null =>
    socket.data.roomCode ? (rooms.get(socket.data.roomCode) ?? null) : null;

  socket.on('createRoom', (name, token, deckOptions, cb) => {
    if (typeof cb !== 'function') return;
    name = String(name ?? '').slice(0, 20).trim() || 'Pirate';
    const code = genCode();
    const room = new Room(code, token);
    room.deckOptions = deckOptions ?? {};
    rooms.set(code, room);
    wireRoom(room);
    room.addHuman(token, name);
    socket.data.playerId = token;
    socket.data.roomCode = code;
    socket.join(`room:${code}`);
    socket.join(`player:${code}:${token}`);
    cb({ ok: true, code });
    broadcastRoom(room);
  });

  socket.on('joinRoom', (code, name, token, cb) => {
    if (typeof cb !== 'function') return;
    code = String(code ?? '').toUpperCase().trim();
    name = String(name ?? '').slice(0, 20).trim() || 'Pirate';
    const room = rooms.get(code);
    if (!room) return cb({ ok: false, error: 'Room not found' });
    const res = room.addHuman(token, name);
    if (typeof res === 'string') return cb({ ok: false, error: res });
    socket.data.playerId = token;
    socket.data.roomCode = code;
    socket.join(`room:${code}`);
    socket.join(`player:${code}:${token}`);
    cb({ ok: true });
    broadcastRoom(room);
    if (room.game) {
      socket.emit('gameUpdate', room.viewFor(res.seat));
    }
  });

  socket.on('leaveRoom', () => {
    const room = currentRoom();
    if (!room || !socket.data.playerId) return;
    room.removePlayer(socket.data.playerId);
    socket.leave(`room:${room.code}`);
    socket.leave(`player:${room.code}:${socket.data.playerId}`);
    socket.data.roomCode = null;
    if (room.isEmpty() && !room.started) {
      room.dispose();
      rooms.delete(room.code);
    } else {
      broadcastRoom(room);
    }
  });

  socket.on('addBot', (difficulty) => {
    const room = currentRoom();
    if (!room || socket.data.playerId !== room.hostId) return;
    if (!['easy', 'medium', 'hard'].includes(difficulty)) return;
    const res = room.addBot(difficulty);
    if (typeof res === 'string') socket.emit('errorMsg', res);
    else broadcastRoom(room);
  });

  socket.on('removeBot', (botId) => {
    const room = currentRoom();
    if (!room || socket.data.playerId !== room.hostId || room.started) return;
    room.removePlayer(botId);
    broadcastRoom(room);
  });

  socket.on('setDeckOptions', (opts) => {
    const room = currentRoom();
    if (!room || socket.data.playerId !== room.hostId || room.started) return;
    room.deckOptions = {
      loot: !!opts?.loot,
      kraken: !!opts?.kraken,
      whale: !!opts?.whale,
    };
    broadcastRoom(room);
  });

  socket.on('startGame', () => {
    const room = currentRoom();
    if (!room || socket.data.playerId !== room.hostId) return;
    const err = room.startGame();
    if (err) return socket.emit('errorMsg', err);
    broadcastRoom(room);
    broadcastGame(room);
    room.scheduleBots();
  });

  socket.on('placeBid', (bid) => {
    const room = currentRoom();
    if (!room || !socket.data.playerId) return;
    const err = room.humanBid(socket.data.playerId, Math.floor(Number(bid)));
    if (err) socket.emit('errorMsg', err);
  });

  socket.on('playCard', (cardId, tigressAs) => {
    const room = currentRoom();
    if (!room || !socket.data.playerId) return;
    const err = room.humanPlay(socket.data.playerId, String(cardId), tigressAs);
    if (err) socket.emit('errorMsg', err);
  });

  socket.on('nextRound', () => {
    const room = currentRoom();
    if (!room || !socket.data.playerId) return;
    const err = room.nextRound(socket.data.playerId);
    if (err) socket.emit('errorMsg', err);
  });

  socket.on('playAgain', () => {
    const room = currentRoom();
    if (!room || socket.data.playerId !== room.hostId) return;
    const err = room.playAgain();
    if (err) return socket.emit('errorMsg', err);
    broadcastRoom(room);
    broadcastGame(room);
  });

  socket.on('disconnect', () => {
    const room = currentRoom();
    if (!room || !socket.data.playerId) return;
    const p = room.players.find((x) => x.id === socket.data.playerId);
    if (p && !p.isBot) {
      p.connected = false;
      broadcastRoom(room);
    }
  });
});

// Reap stale rooms hourly.
setInterval(() => {
  const cutoff = Date.now() - 3 * 60 * 60 * 1000;
  for (const [code, room] of rooms) {
    if (room.lastActivity < cutoff) {
      room.dispose();
      rooms.delete(code);
    }
  }
}, 60 * 60 * 1000).unref();

// Serve the built client in production.
const dist = path.resolve(__dirname, '../../dist');
app.use(express.static(dist));
app.get('*', (_req, res) => {
  res.sendFile(path.join(dist, 'index.html'), (err) => {
    if (err) res.status(404).send('Client not built. Run: npm run build');
  });
});

httpServer.listen(PORT, '0.0.0.0', () => {
  const nets = os.networkInterfaces();
  const addrs: string[] = [];
  for (const list of Object.values(nets)) {
    for (const n of list ?? []) {
      if (n.family === 'IPv4' && !n.internal) addrs.push(n.address);
    }
  }
  console.log(`Skull King server on http://localhost:${PORT}`);
  for (const a of addrs) console.log(`  LAN: http://${a}:${PORT}`);
});
