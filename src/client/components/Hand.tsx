import { motion } from 'framer-motion';
import { useState } from 'react';
import { Card, isSpecial } from '../../shared/cards';
import { SkCard } from './SkCard';

interface Props {
  hand: Card[];
  legalIds: string[];
  canPlay: boolean;
  onPlay: (card: Card) => void;
}

// Display order: escapes, then suits grouped by color (ascending), then
// characters by power. Makes the hand readable at a glance.
const SUIT_ORDER: Record<string, number> = { green: 1, yellow: 2, purple: 3, black: 4 };
const SPECIAL_ORDER: Record<string, number> = {
  escape: 0,
  loot: 0,
  mermaid: 5,
  pirate: 6,
  tigress: 7,
  skullking: 8,
  kraken: 9,
  whale: 9,
};

function sortKey(c: Card): number {
  if (c.kind === 'suit') return SUIT_ORDER[c.suit] * 100 + c.rank;
  return SPECIAL_ORDER[c.special] * 100 + c.idx;
}

export default function Hand({ hand: rawHand, legalIds, canPlay, onPlay }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const hand = [...rawHand].sort((a, b) => sortKey(a) - sortKey(b));
  const n = hand.length;
  const legal = new Set(legalIds);

  // Scale the fan down when cards would overflow the viewport width.
  const cardW = Math.max(92, Math.min(128, window.innerWidth * 0.26));
  const xSpread = Math.min(54, 320 / Math.max(1, n));
  const totalFanW = n > 1 ? (n - 1) * xSpread + cardW : cardW;
  const fanScale = Math.min(1, (window.innerWidth * 0.95) / totalFanW);

  return (
    <div
      className="hand-fan"
      style={fanScale < 1 ? { transform: `scale(${fanScale})`, transformOrigin: '50% 100%' } : undefined}
    >
      {hand.map((c, i) => {
        const mid = (n - 1) / 2;
        const off = i - mid;
        const rot = off * Math.min(7, 42 / Math.max(1, n));
        const x = off * Math.min(54, 320 / Math.max(1, n));
        const y = Math.abs(off) * Math.min(7, 26 / Math.max(1, n));
        const isLegal = legal.has(c.id);
        const isSel = selected === c.id;
        const playable = canPlay && isLegal;
        return (
          <motion.div
            key={c.id}
            className={`hand-card ${playable ? 'playable' : ''} ${canPlay && !isLegal ? 'illegal' : ''}`}
            style={{ zIndex: isSel ? 50 : i }}
            initial={{ y: 200, opacity: 0, rotate: 0 }}
            animate={{
              x,
              y: isSel ? y - 56 : y,
              rotate: rot,
              opacity: 1,
              scale: isSel ? 1.08 : 1,
            }}
            exit={{ y: -80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            onClick={() => {
              if (!playable) {
                setSelected(null);
                return;
              }
              if (isSel) {
                setSelected(null);
                onPlay(c);
              } else {
                setSelected(c.id);
              }
            }}
          >
            <SkCard card={c} />
            {isSel && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{
                  position: 'absolute',
                  top: -26,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: 'var(--gold)',
                  color: '#241703',
                  fontWeight: 800,
                  fontSize: 13,
                  padding: '3px 12px',
                  borderRadius: 999,
                  whiteSpace: 'nowrap',
                }}
              >
                tap to play{isSpecial(c, 'tigress') ? ' ▸ choose' : ''}
              </motion.div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
