// Overlay sheets: bidding, round summary, score history, game end, tigress.

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { PlayerGameView } from '../../shared/protocol';
import { RoundSummaryEntry } from '../../shared/game';
import { useSk, playerToken } from '../store';

export function BidSheet({ view }: { view: PlayerGameView }) {
  const placeBid = useSk((s) => s.placeBid);
  const [sel, setSel] = useState<number | null>(null);
  const [sent, setSent] = useState(false);
  const waitingOn = view.players.filter((p, i) => !view.hasBid[i] && !p.isBot).map((p) => p.name);

  if (view.myBid !== null || sent) {
    return (
      <motion.div
        className="bid-locked-pill"
        initial={{ y: -24, x: '-50%', opacity: 0 }}
        animate={{ y: 0, x: '-50%', opacity: 1 }}
      >
        <b>Bid locked: {view.myBid ?? sel}</b>
        {waitingOn.length > 0 ? ` · waitin' on ${waitingOn.join(', ')}` : " · waitin' on the crew…"}
      </motion.div>
    );
  }

  return (
    <div className="overlay bid-peek">
      <motion.div className="sheet" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <h2>Round {view.round} — Make yer bid</h2>
        <div className="sub">
          ⚓ {view.leaderIdx === view.myIdx ? 'Ye lead the first trick' : `${view.players[view.leaderIdx]?.name} leads the first trick`}
          <br />
          How many tricks will ye take? Yer cards are below ⤵
        </div>
        <div className="bid-grid">
          {Array.from({ length: view.round + 1 }, (_, b) => (
            <button key={b} className={`bid-num ${sel === b ? 'sel' : ''}`} onClick={() => setSel(b)}>
              {b}
            </button>
          ))}
        </div>
        <button
          className="btn btn-gold"
          style={{ width: '100%', marginTop: 10 }}
          disabled={sel === null}
          onClick={() => {
            if (sel !== null) {
              placeBid(sel);
              setSent(true);
            }
          }}
        >
          Lock it in
        </button>
      </motion.div>
    </div>
  );
}

function ScoreRows({ view, summary }: { view: PlayerGameView; summary: RoundSummaryEntry[] }) {
  return (
    <table className="score-table">
      <thead>
        <tr>
          <th style={{ textAlign: 'left' }}>Pirate</th>
          <th>Bid</th>
          <th>Took</th>
          <th>Pts</th>
          <th>✦</th>
          <th>Total</th>
        </tr>
      </thead>
      <tbody>
        {summary.map((e, i) => (
          <tr key={i}>
            <td className="name-cell">{view.players[i]?.name}</td>
            <td>{e.bid}</td>
            <td>{e.tricksWon}</td>
            <td className={e.base >= 0 ? 'pos' : 'neg'}>{e.base > 0 ? `+${e.base}` : e.base}</td>
            <td className="pos">{e.bonus > 0 ? `+${e.bonus}` : '—'}</td>
            <td style={{ fontWeight: 700 }}>{e.scoreAfter}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function RoundSummarySheet({ view, summary }: { view: PlayerGameView; summary: RoundSummaryEntry[] }) {
  const { nextRound, dismissRoundSummary } = useSk();
  const isHost = view.players.find((p) => p.id === playerToken)?.id === useSk.getState().room?.hostId;

  return (
    <div className="overlay">
      <motion.div className="sheet" initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <h2>Round {view.round} — the booty</h2>
        <div className="sub">Scores after {view.round} {view.round === 1 ? 'round' : 'rounds'}</div>
        <ScoreRows view={view} summary={summary} />
        <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
          <button className="btn btn-ghost" style={{ flex: 1 }} onClick={dismissRoundSummary}>
            Peek at table
          </button>
          {isHost && (
            <button
              className="btn btn-gold"
              style={{ flex: 2 }}
              onClick={() => {
                nextRound();
                dismissRoundSummary();
              }}
            >
              Next round ⚓
            </button>
          )}
        </div>
        {!isHost && <div className="waiting-bids">The captain starts the next round…</div>}
      </motion.div>
    </div>
  );
}

export function HistorySheet({ view, onClose }: { view: PlayerGameView; onClose: () => void }) {
  return (
    <div className="overlay" onClick={onClose}>
      <motion.div
        className="sheet"
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2>Captain's log</h2>
        <div className="sub">Standings so far</div>
        <table className="score-table">
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Pirate</th>
              <th>Bid</th>
              <th>Took</th>
              <th>Score</th>
            </tr>
          </thead>
          <tbody>
            {view.players.map((p, i) => (
              <tr key={p.id}>
                <td className="name-cell">{p.name}</td>
                <td>{view.bidsRevealed ? (view.bids[i] ?? '…') : view.hasBid[i] ? '🔒' : '…'}</td>
                <td>{view.tricksWon[i]}</td>
                <td style={{ fontWeight: 700 }}>{view.scores[i]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {view.history.length > 0 && (
          <>
            <div className="sub" style={{ marginTop: 16 }}>
              Past rounds
            </div>
            {view.history
              .map((summary, r) => (
                <details key={r} style={{ marginBottom: 6 }}>
                  <summary style={{ cursor: 'pointer', color: 'var(--gold-light)', fontFamily: 'Pirata One, serif', fontSize: 17 }}>
                    Round {r + 1}
                  </summary>
                  <ScoreRows view={view} summary={summary} />
                </details>
              ))
              .reverse()}
          </>
        )}
        <button className="btn btn-ghost" style={{ width: '100%', marginTop: 14 }} onClick={onClose}>
          Back to battle
        </button>
      </motion.div>
    </div>
  );
}

export function GameEndSheet({ view }: { view: PlayerGameView }) {
  const { playAgain, leaveRoom } = useSk();
  const isHost = useSk.getState().room?.hostId === playerToken;
  const ranked = view.players
    .map((p, i) => ({ p, i, score: view.scores[i] }))
    .sort((a, b) => b.score - a.score);

  return (
    <div className="overlay">
      <motion.div className="sheet" initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        <motion.h2
          initial={{ y: -12 }}
          animate={{ y: 0 }}
          style={{ fontSize: 36 }}
        >
          ☠️ Voyage over!
        </motion.h2>
        <div className="sub">
          {ranked[0] && `${ranked[0].p.name} rules the seven seas`}
        </div>
        <div className="podium">
          {ranked.map((r, place) => (
            <motion.div
              key={r.p.id}
              className={`podium-row ${place === 0 ? 'first' : ''}`}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 + place * 0.12 }}
            >
              <div className="place">{place === 0 ? '👑' : `${place + 1}.`}</div>
              <div className="pname">{r.p.name}</div>
              <div className="pscore">{r.score}</div>
            </motion.div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" style={{ flex: 1 }} onClick={leaveRoom}>
            Abandon ship
          </button>
          {isHost && (
            <button className="btn btn-gold" style={{ flex: 2 }} onClick={playAgain}>
              ⚔️ Rematch
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}

export function TigressModal({ onChoose, onCancel }: { onChoose: (as: 'pirate' | 'escape') => void; onCancel: () => void }) {
  return (
    <div className="overlay" onClick={onCancel}>
      <motion.div
        className="sheet"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2>The Tigress</h2>
        <div className="sub">How does she fight this trick?</div>
        <div className="tigress-choice">
          <button className="as-pirate" onClick={() => onChoose('pirate')}>
            <span className="big">⚔️</span>
            As a Pirate
            <span style={{ fontWeight: 400, fontSize: 13, opacity: 0.8 }}>beats all numbers</span>
          </button>
          <button className="as-escape" onClick={() => onChoose('escape')}>
            <span className="big">🏳️</span>
            As an Escape
            <span style={{ fontWeight: 400, fontSize: 13, opacity: 0.8 }}>always loses</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export function RoundSplash({ round, maxRound }: { round: number; maxRound: number }) {
  const [show, setShow] = useState(true);
  useEffect(() => {
    setShow(true);
    const t = setTimeout(() => setShow(false), 1600);
    return () => clearTimeout(t);
  }, [round]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="round-splash"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="inner"
            initial={{ scale: 1.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 18 }}
          >
            Round {round} <span style={{ opacity: 0.5, fontSize: '0.5em' }}>of {maxRound}</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
