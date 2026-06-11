import { useEffect, useState } from 'react';
import { Card, isSpecial, TigressChoice } from '../../shared/cards';
import { playerToken, useSk } from '../store';
import Hand from '../components/Hand';
import TrickArea from '../components/TrickArea';
import { seatPos } from '../components/seats';
import {
  BidSheet,
  GameEndSheet,
  HistorySheet,
  RoundSplash,
  RoundSummarySheet,
  TigressModal,
} from '../components/Sheets';

export default function Game() {
  const view = useSk((s) => s.game);
  const resolvedTrick = useSk((s) => s.resolvedTrick);
  const roundSummary = useSk((s) => s.roundSummary);
  const playCard = useSk((s) => s.playCard);
  const room = useSk((s) => s.room);
  const nextRound = useSk((s) => s.nextRound);
  const reopenRoundSummary = useSk((s) => s.reopenRoundSummary);
  const [showHistory, setShowHistory] = useState(false);
  const [tigressPending, setTigressPending] = useState<Card | null>(null);

  // Keep the phone screen awake during a game.
  useEffect(() => {
    let lock: any = null;
    const acquire = async () => {
      try {
        lock = await (navigator as any).wakeLock?.request('screen');
      } catch {
        /* not supported / not allowed — fine */
      }
    };
    acquire();
    const onVis = () => document.visibilityState === 'visible' && acquire();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      lock?.release?.().catch(() => {});
    };
  }, []);

  if (!view) return null;

  const me = view.myIdx;
  const myTurn = view.phase === 'playing' && view.turnIdx === me && !resolvedTrick;
  const turnName = view.players[view.turnIdx]?.name;
  const isHost = room?.hostId === playerToken;

  const onPlay = (card: Card) => {
    if (isSpecial(card, 'tigress')) {
      setTigressPending(card);
      return;
    }
    playCard(card.id);
  };

  const onTigress = (as: TigressChoice) => {
    if (tigressPending) playCard(tigressPending.id, as);
    setTigressPending(null);
  };

  return (
    <div className="table">
      <div className="topbar">
        <div className="round-label">
          ⚓ Round {view.round}/{view.maxRound}
          {view.phase === 'playing' && (
            <span style={{ opacity: 0.6, fontSize: 15 }}>
              {' '}
              · trick {Math.min(view.trickNumber, view.round)}
            </span>
          )}
        </div>
        <button className="icon-btn" onClick={() => setShowHistory(true)} aria-label="scores">
          📜
        </button>
      </div>

      <div className="trick-zone">
        <div className="table-oval" />
        {view.players.map((p, i) => {
          if (i === me) return null;
          const isTurn = view.phase === 'playing' && view.turnIdx === i && !resolvedTrick;
          const pos = seatPos(i, me, view.players.length);
          return (
            <div
              key={p.id}
              className={`opp seat ${isTurn ? 'turn' : ''} ${!p.isBot && !p.connected ? 'disconnected' : ''}`}
              style={pos}
            >
              {view.hasBid[i] && view.phase === 'bidding' && <div className="bid-badge">✓</div>}
              {i === view.leaderIdx && view.phase !== 'gameEnd' && <div className="lead-badge">⚓ leads</div>}
              <div className="avatar">{p.isBot ? '🤖' : '🏴‍☠️'}</div>
              <div className="oname">{p.name}</div>
              <div className="obid">
                {view.bidsRevealed ? (
                  <>
                    <b>{view.tricksWon[i]}</b>/{view.bids[i]} · {view.scores[i]}
                  </>
                ) : (
                  <>{view.scores[i]} pts</>
                )}
              </div>
            </div>
          );
        })}
        {view.phase === 'playing' && !resolvedTrick && view.currentTrick.length === 0 && (
          <div className="turn-hint">
            {myTurn ? '— ye lead the trick —' : `${turnName} leads…`}
          </div>
        )}
        {view.phase === 'playing' && !resolvedTrick && view.currentTrick.length > 0 && !myTurn && (
          <div className="turn-hint">{turnName} be thinkin'…</div>
        )}
        {myTurn && view.currentTrick.length > 0 && <div className="turn-hint">— yer turn —</div>}
        <TrickArea
          plays={view.currentTrick}
          resolved={resolvedTrick}
          players={view.players}
          myIdx={me}
          playerCount={view.players.length}
        />
        {view.phase === 'roundEnd' && !roundSummary && !resolvedTrick && (
          <div className="roundend-controls">
            <button className="btn btn-ghost" onClick={reopenRoundSummary}>
              📜 Scores
            </button>
            {isHost && (
              <button className="btn btn-gold" onClick={nextRound}>
                Next round ⚓
              </button>
            )}
          </div>
        )}
      </div>

      <div className="hand-area">
        {view.bidsRevealed && (
          <div className="my-status">
            <span>
              Tricks <b>{view.tricksWon[me]}</b>/{view.bids[me] ?? '—'}
            </span>
            <span style={{ opacity: 0.4 }}>|</span>
            <span>
              Score <b>{view.scores[me]}</b>
            </span>
            {view.bonus[me] > 0 && (
              <>
                <span style={{ opacity: 0.4 }}>|</span>
                <span>
                  ✦ <b>+{view.bonus[me]}</b>
                </span>
              </>
            )}
          </div>
        )}
        <Hand hand={view.myHand} legalIds={view.legalCardIds} canPlay={myTurn} onPlay={onPlay} />
      </div>

      <RoundSplash round={view.round} maxRound={view.maxRound} />
      {view.phase === 'bidding' && <BidSheet view={view} />}
      {roundSummary && view.phase !== 'gameEnd' && <RoundSummarySheet view={view} summary={roundSummary} />}
      {view.phase === 'gameEnd' && !resolvedTrick && <GameEndSheet view={view} />}
      {showHistory && <HistorySheet view={view} onClose={() => setShowHistory(false)} />}
      {tigressPending && <TigressModal onChoose={onTigress} onCancel={() => setTigressPending(null)} />}
    </div>
  );
}
