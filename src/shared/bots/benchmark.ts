// Bot benchmark: pits difficulties against each other over many games.
// Run: npx tsx src/shared/bots/benchmark.ts [games] [matchup]
// matchup: hm = hard vs medium (default), me = medium vs easy, he = hard vs easy

import { createBot } from './index';
import { Difficulty } from './types';
import { runGame } from './runner';

const games = parseInt(process.argv[2] ?? '40', 10);
const matchup = process.argv[3] ?? 'hm';

const pairs: Record<string, [Difficulty, Difficulty]> = {
  hm: ['hard', 'medium'],
  me: ['medium', 'easy'],
  he: ['hard', 'easy'],
};
const [a, b] = pairs[matchup] ?? pairs.hm;

// 4 seats: a, b, a, b — alternate to cancel seat bias.
let winsA = 0;
let winsB = 0;
let totalA = 0;
let totalB = 0;
const t0 = Date.now();

for (let g = 0; g < games; g++) {
  const seatTypes: Difficulty[] = g % 2 === 0 ? [a, b, a, b] : [b, a, b, a];
  const bots = seatTypes.map((d, i) => createBot(d, g * 31 + i));
  const res = runGame(bots, 1000 + g);
  const bestScore = Math.max(...res.scores);
  for (let i = 0; i < 4; i++) {
    if (seatTypes[i] === a) totalA += res.scores[i];
    else totalB += res.scores[i];
  }
  // Game win: any seat of that type achieved the top score.
  const aWon = res.scores.some((s, i) => s === bestScore && seatTypes[i] === a);
  const bWon = res.scores.some((s, i) => s === bestScore && seatTypes[i] === b);
  if (aWon && !bWon) winsA++;
  else if (bWon && !aWon) winsB++; // ties across types count for neither
  process.stdout.write(`\rgame ${g + 1}/${games}  ${a}:${winsA} ${b}:${winsB}   `);
}

const secs = ((Date.now() - t0) / 1000).toFixed(1);
console.log(`\n\n=== ${a} vs ${b} over ${games} games (2 seats each, ${secs}s) ===`);
console.log(`${a}: ${winsA} wins, avg score ${(totalA / (games * 2)).toFixed(1)}`);
console.log(`${b}: ${winsB} wins, avg score ${(totalB / (games * 2)).toFixed(1)}`);
console.log(`win rate ${a}: ${((winsA / Math.max(1, winsA + winsB)) * 100).toFixed(0)}%`);
