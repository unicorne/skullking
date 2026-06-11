// Server-authoritative Skull King game state machine.

import { buildDeck, Card, DeckOptions, isSpecial, TigressChoice } from './cards';
import { mulberry32, Rng, shuffle } from './rng';
import { scoreRound } from './scoring';
import { legalPlays, PlayedCard, resolveTrick, totalBonus, trickBonuses, TrickResult } from './trick';

export type Phase = 'bidding' | 'playing' | 'roundEnd' | 'gameEnd';

export interface CompletedTrick {
  plays: PlayedCard[];
  result: TrickResult;
  bonus: number;
  /** loot alliances formed: lootPlayer -> winner */
  alliances: Array<{ from: number; to: number }>;
}

export interface PlayerRoundState {
  bid: number | null;
  tricksWon: number;
  bonus: number;
  hand: Card[];
}

export interface RoundSummaryEntry {
  bid: number;
  tricksWon: number;
  base: number;
  bonus: number;
  total: number;
  scoreAfter: number;
}

export interface GameConfig {
  playerCount: number;
  maxRound?: number; // default 10
  deck?: DeckOptions;
  seed?: number;
}

export interface GameState {
  config: Required<Pick<GameConfig, 'playerCount' | 'maxRound'>> & { deck: DeckOptions; seed: number };
  phase: Phase;
  round: number; // 1..maxRound
  dealerIdx: number;
  leaderIdx: number; // leads current trick
  turnIdx: number; // whose turn (bidding: unused, all bid simultaneously)
  players: PlayerRoundState[];
  scores: number[];
  currentTrick: PlayedCard[];
  completedTricks: CompletedTrick[];
  /** alliances pending for this round: [lootPlayerIdx, trickWinnerIdx] */
  alliances: Array<{ from: number; to: number }>;
  lastRoundSummary: RoundSummaryEntry[] | null;
  history: RoundSummaryEntry[][];
  rngState: number;
}

export function maxRoundFor(playerCount: number, deck: DeckOptions): number {
  const deckSize = buildDeck(deck).length;
  return Math.min(10, Math.floor(deckSize / playerCount));
}

export function newGame(cfg: GameConfig): GameState {
  const seed = cfg.seed ?? Math.floor(Math.random() * 2 ** 31);
  const deckOpts = cfg.deck ?? {};
  const maxRound = Math.min(cfg.maxRound ?? 10, maxRoundFor(cfg.playerCount, deckOpts));
  const st: GameState = {
    config: { playerCount: cfg.playerCount, maxRound, deck: deckOpts, seed },
    phase: 'bidding',
    round: 1,
    dealerIdx: 0,
    leaderIdx: 1 % cfg.playerCount,
    turnIdx: 1 % cfg.playerCount,
    players: [],
    scores: new Array(cfg.playerCount).fill(0),
    currentTrick: [],
    completedTricks: [],
    alliances: [],
    lastRoundSummary: null,
    history: [],
    rngState: seed,
  };
  deal(st);
  return st;
}

function nextSeed(st: GameState): number {
  // Derive a fresh seed per deal so each round reshuffles differently but deterministically.
  const rng = mulberry32(st.rngState);
  st.rngState = Math.floor(rng() * 2 ** 31);
  return st.rngState;
}

function deal(st: GameState) {
  const rng: Rng = mulberry32(nextSeed(st));
  const deck = shuffle(buildDeck(st.config.deck), rng);
  st.players = [];
  for (let i = 0; i < st.config.playerCount; i++) {
    st.players.push({
      bid: null,
      tricksWon: 0,
      bonus: 0,
      hand: deck.slice(i * st.round, (i + 1) * st.round),
    });
  }
  st.currentTrick = [];
  st.completedTricks = [];
  st.alliances = [];
  st.phase = 'bidding';
  st.leaderIdx = (st.dealerIdx + 1) % st.config.playerCount;
  st.turnIdx = st.leaderIdx;
}

export function allBid(st: GameState): boolean {
  return st.players.every((p) => p.bid !== null);
}

export function placeBid(st: GameState, playerIdx: number, bid: number): void {
  if (st.phase !== 'bidding') throw new Error('Not bidding phase');
  if (bid < 0 || bid > st.round) throw new Error('Invalid bid');
  st.players[playerIdx].bid = bid;
  if (allBid(st)) {
    st.phase = 'playing';
    st.turnIdx = st.leaderIdx;
  }
}

export function legalPlaysFor(st: GameState, playerIdx: number): Card[] {
  if (st.phase !== 'playing' || st.turnIdx !== playerIdx) return [];
  return legalPlays(st.players[playerIdx].hand, st.currentTrick);
}

export interface PlayOutcome {
  trickComplete: boolean;
  trick?: CompletedTrick;
  roundComplete: boolean;
  gameComplete: boolean;
}

export function playCard(
  st: GameState,
  playerIdx: number,
  cardId: string,
  tigressAs?: TigressChoice
): PlayOutcome {
  if (st.phase !== 'playing') throw new Error('Not playing phase');
  if (st.turnIdx !== playerIdx) throw new Error('Not your turn');
  const hand = st.players[playerIdx].hand;
  const card = hand.find((c) => c.id === cardId);
  if (!card) throw new Error('Card not in hand');
  const legal = legalPlays(hand, st.currentTrick);
  if (!legal.some((c) => c.id === cardId)) throw new Error('Illegal play: must follow suit');
  if (isSpecial(card, 'tigress') && tigressAs !== 'pirate' && tigressAs !== 'escape') {
    throw new Error('Tigress requires a declaration');
  }

  st.players[playerIdx].hand = hand.filter((c) => c.id !== cardId);
  st.currentTrick.push({ playerIdx, card, tigressAs: isSpecial(card, 'tigress') ? tigressAs : undefined });

  if (st.currentTrick.length < st.config.playerCount) {
    st.turnIdx = (st.turnIdx + 1) % st.config.playerCount;
    return { trickComplete: false, roundComplete: false, gameComplete: false };
  }

  // Trick complete
  const plays = st.currentTrick;
  const result = resolveTrick(plays);
  const alliances: Array<{ from: number; to: number }> = [];
  let bonus = 0;
  if (!result.destroyed) {
    const winnerPlayer = plays[result.winnerPlayIdx].playerIdx;
    st.players[winnerPlayer].tricksWon++;
    const b = trickBonuses(plays, result.winnerPlayIdx);
    bonus = totalBonus(b);
    st.players[winnerPlayer].bonus += bonus;
    for (const p of plays) {
      if (isSpecial(p.card, 'loot') && p.playerIdx !== winnerPlayer) {
        alliances.push({ from: p.playerIdx, to: winnerPlayer });
      }
    }
    st.alliances.push(...alliances);
  }
  const trick: CompletedTrick = { plays, result, bonus, alliances };
  st.completedTricks.push(trick);
  st.currentTrick = [];
  st.leaderIdx = result.nextLeaderPlayerIdx;
  st.turnIdx = st.leaderIdx;

  const roundComplete = st.players.every((p) => p.hand.length === 0);
  if (!roundComplete) {
    return { trickComplete: true, trick, roundComplete: false, gameComplete: false };
  }

  finishRound(st);
  const gameComplete = (st.phase as Phase) === 'gameEnd';
  return { trickComplete: true, trick, roundComplete: true, gameComplete };
}

function finishRound(st: GameState) {
  const summary: RoundSummaryEntry[] = [];
  // Loot alliance: both partners must have made their bid.
  const made = (i: number) => {
    const p = st.players[i];
    return p.bid !== null && p.tricksWon === p.bid;
  };
  const lootBonusFor = new Array(st.config.playerCount).fill(0);
  for (const a of st.alliances) {
    if (made(a.from) && made(a.to)) {
      lootBonusFor[a.from] += 20;
      lootBonusFor[a.to] += 20;
    }
  }
  for (let i = 0; i < st.config.playerCount; i++) {
    const p = st.players[i];
    const rs = scoreRound({
      bid: p.bid ?? 0,
      tricksWon: p.tricksWon,
      cardsDealt: st.round,
      bonus: p.bonus,
      lootBonus: lootBonusFor[i],
    });
    st.scores[i] += rs.total;
    summary.push({
      bid: p.bid ?? 0,
      tricksWon: p.tricksWon,
      base: rs.base,
      bonus: rs.bonus,
      total: rs.total,
      scoreAfter: st.scores[i],
    });
  }
  st.lastRoundSummary = summary;
  st.history.push(summary);

  if (st.round >= st.config.maxRound) {
    st.phase = 'gameEnd';
  } else {
    st.phase = 'roundEnd';
  }
}

/** Advance from roundEnd to the next round's bidding. */
export function startNextRound(st: GameState) {
  if (st.phase !== 'roundEnd') throw new Error('Round not over');
  st.round++;
  st.dealerIdx = (st.dealerIdx + 1) % st.config.playerCount;
  deal(st);
}

export function winners(st: GameState): number[] {
  const max = Math.max(...st.scores);
  return st.scores.map((s, i) => (s === max ? i : -1)).filter((i) => i >= 0);
}
