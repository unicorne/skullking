import { motion } from 'framer-motion';
import { useSk, playerToken } from '../store';
import { Difficulty } from '../../shared/bots/types';

const DIFF_LABEL: Record<Difficulty, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

export default function Lobby() {
  const { room, addBot, removeBot, startGame, leaveRoom, setDeckOptions } = useSk();
  if (!room) return null;

  const isHost = room.hostId === playerToken;
  const opts = room.deckOptions;

  return (
    <div className="screen">
      <div className="lobby">
        <motion.div className="room-code" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
          <div className="code">{room.code}</div>
          <div className="hint">Mateys open this site and join with this code — from anywhere</div>
        </motion.div>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {room.players.map((p, i) => (
            <motion.div
              key={p.id}
              className="player-row"
              initial={{ opacity: 0, x: -14 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <div className="avatar">{p.isBot ? '🤖' : '🏴‍☠️'}</div>
              <div className="pname">{p.name}</div>
              {p.id === room.hostId && <span className="tag tag-host">Captain</span>}
              {p.isBot && p.difficulty && <span className={`tag tag-${p.difficulty}`}>{DIFF_LABEL[p.difficulty]}</span>}
              {!p.isBot && !p.connected && <span className="tag tag-off">away</span>}
              {isHost && p.isBot && (
                <button className="btn btn-danger" style={{ padding: '6px 10px', fontSize: 13 }} onClick={() => removeBot(p.id)}>
                  ✕
                </button>
              )}
            </motion.div>
          ))}
          {room.players.length < 2 && (
            <div style={{ color: 'var(--ink-dim)', fontStyle: 'italic', textAlign: 'center', padding: 8 }}>
              Ye need at least 2 in the crew…
            </div>
          )}
        </div>

        {isHost && (
          <>
            <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>Add a bot</div>
              <div className="bot-buttons">
                <button className="btn btn-ghost" onClick={() => addBot('easy')}>
                  🐣 Easy
                </button>
                <button className="btn btn-ghost" onClick={() => addBot('medium')}>
                  ⚔️ Medium
                </button>
                <button className="btn btn-ghost" onClick={() => addBot('hard')}>
                  💀 Hard
                </button>
              </div>
              <div style={{ fontWeight: 700, fontSize: 15, marginTop: 4 }}>Advanced cards</div>
              <div className="deck-options">
                <button className={`chip ${opts.loot ? 'on' : ''}`} onClick={() => setDeckOptions({ ...opts, loot: !opts.loot })}>
                  💰 Loot ×2
                </button>
                <button className={`chip ${opts.kraken ? 'on' : ''}`} onClick={() => setDeckOptions({ ...opts, kraken: !opts.kraken })}>
                  🐙 Kraken
                </button>
                <button className={`chip ${opts.whale ? 'on' : ''}`} onClick={() => setDeckOptions({ ...opts, whale: !opts.whale })}>
                  🐋 White Whale
                </button>
              </div>
            </div>

            <button className="btn btn-gold" style={{ fontSize: 20, padding: '16px 22px' }} onClick={startGame} disabled={room.players.length < 2}>
              ☠️ Set Sail
            </button>
          </>
        )}
        {!isHost && (
          <div style={{ textAlign: 'center', color: 'var(--ink-dim)', fontStyle: 'italic' }}>
            Waitin' on the captain to set sail…
          </div>
        )}

        <button className="btn btn-ghost" onClick={leaveRoom}>
          Leave crew
        </button>
      </div>
    </div>
  );
}
