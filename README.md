# ☠️ Skull King

A polished, mobile-first multiplayer implementation of the trick-taking game **Skull King**
(Grandpa Beck's Games) — play with friends on your phones over local Wi-Fi, fill empty seats
with AI bots, and try to beat the **Hard** bot if you dare.

## Quick start

```bash
npm install
npm run build     # build the client once
npm start         # serve game + client on port 3001
```

The server prints your LAN address, e.g.

```
Skull King server on http://localhost:3001
  LAN: http://192.168.178.85:3001
```

Everyone opens the **LAN URL on their phone browser** (same Wi-Fi), one player taps
**Create a Crew**, shares the 4-letter room code, the others **Join** — set sail. 2–8 players;
empty seats can be filled with bots from the lobby.

### Development

```bash
npm run dev       # vite dev server (5173, hot reload) + game server (3001)
npm test          # 38 engine tests (rules, tricks, scoring, full-game)
```

## The bots

| Difficulty | Engine | Strength |
|---|---|---|
| 🐣 **Easy** | noisy bidding, mostly-random play | beginner fodder |
| ⚔️ **Medium** | tuned heuristics: per-card win estimates, duck/win trick logic | solid club player |
| 💀 **Hard** | **ISMCTS** — Information Set Monte Carlo Tree Search with determinization, max-n backprop, void inference + Monte Carlo simulation bidding (400 sampled worlds per bid) | superhuman-leaning |

The Hard bot needs no GPU and no training data: every decision it samples hundreds of
possible hidden-hand worlds consistent with everything it has observed (cards played, suits
players couldn't follow), then runs a UCT tree search across those worlds, rolling each one
out to the end of the round.

**Benchmark results** (4-player games, 2 seats per side, alternating seats):

| Matchup | Games | Win rate | Avg score |
|---|---|---|---|
| Hard vs Medium | 10 | **89%** hard | 227 vs 103 |
| Medium vs Easy | 200 | **71%** medium | 131 vs 60 |

Reproduce with `npx tsx src/shared/bots/benchmark.ts 20 hm` (also `me`, `he`).

## Rules implemented

Full Simplified Rulebook (2024): 10 rounds, exact-bid scoring (20/trick, ±10 penalties,
zero-bids worth ±10×round), bonus points (suit 14s +10, black 14 +20, mermaid-captured-by-pirate
+20, pirate-captured-by-Skull-King +30, Skull King-captured-by-mermaid +40), Tigress
declaration, escape/character lead-suit rules — plus the optional **advanced cards**, toggleable
in the lobby: Loot (alliances), Kraken (destroys the trick), White Whale (highest number wins).

## Tech

- **Engine** `src/shared/` — pure TypeScript rules engine, deterministic & fully tested
- **Bots** `src/shared/bots/` — heuristics, fast round simulator, ISMCTS
- **Server** `src/server/` — Express + Socket.IO; rooms, redacted per-player views,
  reconnection by device token (reload your phone mid-game, you're still seated)
- **Client** `src/client/` — React + Vite + framer-motion + zustand; every card is bespoke
  hand-drawn SVG; spring-physics card animations; screen wake-lock during games

### Scripts

| Command | What |
|---|---|
| `npm run dev` | client (5173) + server (3001), hot reload |
| `npm run build` | production client build to `dist/` |
| `npm start` | production server (serves `dist/`) on `PORT` (default 3001) |
| `npm test` | engine test suite |
| `npx tsx scripts/e2e.ts` | headless full-game smoke test against a running server |
| `npx tsx scripts/screenshot.ts` | phone-sized browser screenshots of every screen |
