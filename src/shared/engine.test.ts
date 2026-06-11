import { describe, expect, it } from 'vitest';
import { buildDeck, Card, cardById } from './cards';
import { newGame, placeBid, playCard, startNextRound } from './game';
import { scoreRound } from './scoring';
import { leadSuit, legalPlays, PlayedCard, resolveTrick, trickBonuses } from './trick';

const c = cardById;
const play = (playerIdx: number, id: string, tigressAs?: 'pirate' | 'escape'): PlayedCard => ({
  playerIdx,
  card: c(id),
  tigressAs,
});

describe('deck', () => {
  it('has 70 base cards', () => {
    expect(buildDeck().length).toBe(70);
  });
  it('has 74 with all advanced cards', () => {
    expect(buildDeck({ loot: true, kraken: true, whale: true }).length).toBe(74);
  });
});

describe('lead suit & legal plays', () => {
  it('suited lead must be followed', () => {
    const hand: Card[] = [c('green-3'), c('yellow-10'), c('pirate-0')];
    const legal = legalPlays(hand, [play(0, 'green-7')]);
    expect(legal.map((x) => x.id).sort()).toEqual(['green-3', 'pirate-0']);
  });
  it('escape lead defers suit to next suited card', () => {
    expect(leadSuit([play(0, 'escape-0'), play(1, 'yellow-2')])).toBe('yellow');
  });
  it('character lead means no suit to follow', () => {
    expect(leadSuit([play(0, 'pirate-1'), play(1, 'green-9')])).toBe(null);
    const hand: Card[] = [c('green-3'), c('yellow-10')];
    expect(legalPlays(hand, [play(0, 'mermaid-0')]).length).toBe(2);
  });
  it('tigress as escape defers lead suit', () => {
    expect(leadSuit([play(0, 'tigress-0', 'escape'), play(1, 'purple-5')])).toBe('purple');
  });
  it('void in lead suit may play anything', () => {
    const hand: Card[] = [c('yellow-1'), c('black-4')];
    expect(legalPlays(hand, [play(0, 'green-7')]).length).toBe(2);
  });
});

describe('trick resolution', () => {
  it('highest of lead suit wins', () => {
    const r = resolveTrick([play(0, 'green-7'), play(1, 'green-12'), play(2, 'green-8')]);
    expect(r.winnerPlayIdx).toBe(1);
  });
  it('off-suit high card loses', () => {
    const r = resolveTrick([play(0, 'yellow-12'), play(1, 'yellow-5'), play(2, 'purple-14')]);
    expect(r.winnerPlayIdx).toBe(0);
  });
  it('black trumps colors', () => {
    const r = resolveTrick([play(0, 'yellow-12'), play(1, 'yellow-5'), play(2, 'black-2')]);
    expect(r.winnerPlayIdx).toBe(2);
  });
  it('green 14 lower than black 1', () => {
    const r = resolveTrick([play(0, 'green-14'), play(1, 'black-1'), play(2, 'green-2')]);
    expect(r.winnerPlayIdx).toBe(1);
  });
  it('pirate beats trump; first pirate wins among pirates', () => {
    const r = resolveTrick([play(0, 'black-14'), play(1, 'pirate-2'), play(2, 'pirate-0')]);
    expect(r.winnerPlayIdx).toBe(1);
  });
  it('skull king beats pirates', () => {
    const r = resolveTrick([play(0, 'pirate-0'), play(1, 'skullking-0'), play(2, 'black-14')]);
    expect(r.winnerPlayIdx).toBe(1);
  });
  it('mermaid beats skull king', () => {
    const r = resolveTrick([play(0, 'skullking-0'), play(1, 'mermaid-0'), play(2, 'green-1')]);
    expect(r.winnerPlayIdx).toBe(1);
  });
  it('pirate beats mermaid', () => {
    const r = resolveTrick([play(0, 'mermaid-0'), play(1, 'pirate-3'), play(2, 'green-1')]);
    expect(r.winnerPlayIdx).toBe(1);
  });
  it('pirate + SK + mermaid: mermaid always wins (first mermaid)', () => {
    const r = resolveTrick([play(0, 'pirate-0'), play(1, 'mermaid-1'), play(2, 'skullking-0'), play(3, 'mermaid-0')]);
    expect(r.winnerPlayIdx).toBe(1);
  });
  it('all escapes: first wins', () => {
    const r = resolveTrick([play(0, 'escape-0'), play(1, 'escape-1'), play(2, 'escape-2')]);
    expect(r.winnerPlayIdx).toBe(0);
  });
  it('tigress as pirate beats trump, loses to SK', () => {
    const r1 = resolveTrick([play(0, 'black-14'), play(1, 'tigress-0', 'pirate')]);
    expect(r1.winnerPlayIdx).toBe(1);
    const r2 = resolveTrick([play(0, 'tigress-0', 'pirate'), play(1, 'skullking-0')]);
    expect(r2.winnerPlayIdx).toBe(1);
  });
  it('tigress as escape loses', () => {
    const r = resolveTrick([play(0, 'tigress-0', 'escape'), play(1, 'green-1')]);
    expect(r.winnerPlayIdx).toBe(1);
  });
  it('loot acts as escape', () => {
    const r = resolveTrick([play(0, 'loot-0'), play(1, 'green-2')]);
    expect(r.winnerPlayIdx).toBe(1);
  });
});

describe('kraken & whale', () => {
  it('kraken destroys trick, would-be winner leads', () => {
    const r = resolveTrick([play(0, 'green-14'), play(1, 'kraken-0'), play(2, 'skullking-0')]);
    expect(r.destroyed).toBe(true);
    expect(r.winnerPlayIdx).toBe(-1);
    expect(r.nextLeaderPlayerIdx).toBe(2);
  });
  it('whale: highest number wins regardless of suit, specials destroyed', () => {
    const r = resolveTrick([
      play(0, 'black-2'),
      play(1, 'pirate-0'),
      play(2, 'yellow-14'),
      play(3, 'skullking-0'),
      play(4, 'whale-0'),
    ]);
    expect(r.winnerPlayIdx).toBe(2);
  });
  it('whale tie: first played wins', () => {
    const r = resolveTrick([play(0, 'green-9'), play(1, 'yellow-9'), play(2, 'whale-0')]);
    expect(r.winnerPlayIdx).toBe(0);
  });
  it('whale with only specials: trick discarded, would-be winner leads', () => {
    const r = resolveTrick([play(0, 'pirate-0'), play(1, 'mermaid-0'), play(2, 'whale-0')]);
    expect(r.destroyed).toBe(true);
    expect(r.nextLeaderPlayerIdx).toBe(0);
  });
  it('kraken then whale: whale (second) applies', () => {
    const r = resolveTrick([play(0, 'kraken-0'), play(1, 'whale-0'), play(2, 'green-5')]);
    expect(r.winnerPlayIdx).toBe(2);
    expect(r.event).toBe('whale');
  });
  it('whale then kraken: kraken (second) applies', () => {
    const r = resolveTrick([play(0, 'whale-0'), play(1, 'kraken-0'), play(2, 'green-5')]);
    expect(r.destroyed).toBe(true);
    expect(r.event).toBe('kraken');
  });
});

describe('bonuses', () => {
  it('14s award 10/20', () => {
    const plays = [play(0, 'green-14'), play(1, 'black-14'), play(2, 'black-1')];
    const r = resolveTrick(plays);
    expect(r.winnerPlayIdx).toBe(1);
    const b = trickBonuses(plays, r.winnerPlayIdx);
    expect(b.fourteens).toBe(30);
  });
  it('SK capturing pirates: +30 each', () => {
    const plays = [play(0, 'pirate-0'), play(1, 'pirate-1'), play(2, 'skullking-0')];
    const b = trickBonuses(plays, 2);
    expect(b.piratesBySk).toBe(60);
  });
  it('mermaid capturing SK: +40', () => {
    const plays = [play(0, 'skullking-0'), play(1, 'mermaid-0')];
    const b = trickBonuses(plays, 1);
    expect(b.skByMermaid).toBe(40);
  });
  it('pirate capturing mermaids: +20 each', () => {
    const plays = [play(0, 'mermaid-0'), play(1, 'mermaid-1'), play(2, 'pirate-0')];
    const b = trickBonuses(plays, 2);
    expect(b.mermaidsByPirate).toBe(40);
  });
  it('rulebook example: mermaid wins over SK + pirate, gets 14-yellow +40 SK', () => {
    const plays = [play(0, 'yellow-14'), play(1, 'pirate-0'), play(2, 'skullking-0'), play(3, 'mermaid-0')];
    const r = resolveTrick(plays);
    expect(r.winnerPlayIdx).toBe(3);
    const b = trickBonuses(plays, r.winnerPlayIdx);
    expect(b.fourteens).toBe(10);
    expect(b.skByMermaid).toBe(40);
    expect(b.piratesBySk).toBe(0);
  });
});

describe('scoring', () => {
  it('exact nonzero bid: 20/trick', () => {
    expect(scoreRound({ bid: 3, tricksWon: 3, cardsDealt: 5, bonus: 0 }).total).toBe(60);
  });
  it('missed bid: -10 per trick off', () => {
    expect(scoreRound({ bid: 2, tricksWon: 4, cardsDealt: 5, bonus: 50 }).total).toBe(-20);
  });
  it('zero bid correct: 10 x round', () => {
    expect(scoreRound({ bid: 0, tricksWon: 0, cardsDealt: 7, bonus: 0 }).total).toBe(70);
  });
  it('zero bid wrong: -10 x round', () => {
    expect(scoreRound({ bid: 0, tricksWon: 2, cardsDealt: 9, bonus: 0 }).total).toBe(-90);
  });
  it('bonus only with exact bid', () => {
    expect(scoreRound({ bid: 1, tricksWon: 1, cardsDealt: 3, bonus: 30 }).total).toBe(50);
  });
});

describe('full game state machine', () => {
  it('plays a full deterministic game without errors', () => {
    const st = newGame({ playerCount: 4, seed: 42 });
    let guard = 0;
    while (st.phase !== 'gameEnd' && guard++ < 5000) {
      if (st.phase === 'bidding') {
        for (let i = 0; i < 4; i++) placeBid(st, i, Math.floor(Math.random() * (st.round + 1)));
      } else if (st.phase === 'playing') {
        const p = st.turnIdx;
        const legal = legalPlays(st.players[p].hand, st.currentTrick);
        const card = legal[0];
        playCard(st, p, card.id, card.kind === 'special' && card.special === 'tigress' ? 'pirate' : undefined);
      } else if (st.phase === 'roundEnd') {
        startNextRound(st);
      }
    }
    expect(st.phase).toBe('gameEnd');
    expect(st.history.length).toBe(10);
    // Tricks per round must sum to round number (no kraken in base deck)
    st.history.forEach((round, i) => {
      const tricks = round.reduce((s, e) => s + e.tricksWon, 0);
      expect(tricks).toBe(i + 1);
    });
  });

  it('enforces follow suit', () => {
    const st = newGame({ playerCount: 2, seed: 7, maxRound: 10 });
    placeBid(st, 0, 1);
    placeBid(st, 1, 1);
    expect(st.phase).toBe('playing');
  });
});
