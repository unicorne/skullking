import { AnimatePresence, motion } from 'framer-motion';
import { isSpecial } from '../../shared/cards';
import { CompletedTrick } from '../../shared/game';
import { PlayedCard } from '../../shared/trick';
import { LobbyPlayer } from '../../shared/protocol';
import { SkCard } from './SkCard';
import { trickOffset } from './seats';

interface Props {
  plays: PlayedCard[];
  resolved: CompletedTrick | null;
  players: LobbyPlayer[];
  myIdx: number;
  playerCount: number;
}

export default function TrickArea({ plays, resolved, players, myIdx, playerCount }: Props) {
  const shown = resolved ? resolved.plays : plays;
  const winnerIdx = resolved && resolved.result.winnerPlayIdx >= 0 ? resolved.result.winnerPlayIdx : -1;
  const winnerName =
    resolved &&
    (resolved.result.destroyed
      ? resolved.result.event === 'kraken'
        ? '🐙 The Kraken devours the trick!'
        : '🐋 The Whale sinks the trick!'
      : `${players[resolved.plays[resolved.result.winnerPlayIdx].playerIdx]?.name ?? '??'} takes the trick`);

  return (
    <>
      <AnimatePresence>
        {shown.map((p, i) => {
          const pos = trickOffset(p.playerIdx, myIdx, playerCount);
          const isWinner = resolved !== null && i === winnerIdx;
          return (
            <motion.div
              key={`${p.card.id}-${i}`}
              className={`trick-card ${isWinner ? 'winner' : ''}`}
              initial={{ x: pos.x * 3.2, y: pos.y * 3.4, opacity: 0, rotate: pos.rot * 2, scale: 0.7 }}
              animate={{
                x: pos.x,
                y: pos.y,
                opacity: resolved && !isWinner && winnerIdx >= 0 ? 0.55 : 1,
                rotate: pos.rot,
                scale: isWinner ? 1.14 : 1,
              }}
              exit={{ y: -240, opacity: 0, scale: 0.6, transition: { duration: 0.45 } }}
              transition={{ type: 'spring', stiffness: 300, damping: 26 }}
              style={{ zIndex: isWinner ? 10 : i + 1 }}
            >
              <div className="who">{players[p.playerIdx]?.name ?? '??'}</div>
              <SkCard card={p.card} />
              {isSpecial(p.card, 'tigress') && p.tigressAs && (
                <motion.div
                  className={`tigress-ribbon ${p.tigressAs}`}
                  initial={{ scale: 0.3, opacity: 0, x: '-50%', rotate: -6 }}
                  animate={{ scale: 1, opacity: 1, x: '-50%', rotate: -6 }}
                  transition={{ delay: 0.18, type: 'spring', stiffness: 400, damping: 18 }}
                >
                  {p.tigressAs === 'pirate' ? '⚔️ Pirate' : '🏳️ Escape'}
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
      <AnimatePresence>
        {resolved && winnerName && (
          <motion.div
            className="trick-banner"
            initial={{ opacity: 0, y: 18, x: '-50%', scale: 0.9 }}
            animate={{ opacity: 1, y: 0, x: '-50%', scale: 1 }}
            exit={{ opacity: 0, y: -8, x: '-50%' }}
            transition={{ delay: 0.35 }}
          >
            {winnerName}
            {resolved.bonus > 0 && !resolved.result.destroyed ? `  +${resolved.bonus} ✦` : ''}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
