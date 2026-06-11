// Round scoring per the official rulebook.

export interface RoundScoreInput {
  bid: number;
  tricksWon: number;
  cardsDealt: number; // = round number
  bonus: number; // bonuses collected in tricks (only count if bid exact)
  /** +20 loot alliance bonuses already validated elsewhere */
  lootBonus?: number;
}

export interface RoundScore {
  base: number;
  bonus: number;
  total: number;
}

export function scoreRound(inp: RoundScoreInput): RoundScore {
  const { bid, tricksWon, cardsDealt } = inp;
  let base: number;
  let bonus = 0;
  if (bid === 0) {
    if (tricksWon === 0) {
      base = 10 * cardsDealt;
      bonus = inp.bonus + (inp.lootBonus ?? 0);
    } else {
      base = -10 * cardsDealt;
    }
  } else if (tricksWon === bid) {
    base = 20 * bid;
    bonus = inp.bonus + (inp.lootBonus ?? 0);
  } else {
    base = -10 * Math.abs(tricksWon - bid);
  }
  return { base, bonus, total: base + bonus };
}
