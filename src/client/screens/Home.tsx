import { motion } from 'framer-motion';
import { useState } from 'react';
import { useSk } from '../store';

export default function Home() {
  const { name, setName, createRoom, joinRoom, setError } = useSk();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  const ensureName = (): boolean => {
    if (name.trim().length === 0) {
      setError('Enter yer pirate name first!');
      return false;
    }
    return true;
  };

  const onCreate = async () => {
    if (!ensureName() || busy) return;
    setBusy(true);
    const err = await createRoom({});
    setBusy(false);
    if (err) setError(err);
  };

  const onJoin = async () => {
    if (!ensureName() || busy) return;
    if (code.trim().length !== 4) {
      setError('Room codes have 4 letters');
      return;
    }
    setBusy(true);
    const err = await joinRoom(code.trim().toUpperCase());
    setBusy(false);
    if (err) setError(err);
  };

  return (
    <div className="screen">
      <motion.div
        className="home-logo"
        initial={{ opacity: 0, y: -18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <h1>
          Skull
          <br />
          King
        </h1>
        <div className="tagline">Bid true, or walk the plank</div>
      </motion.div>

      <motion.div
        className="home-card panel"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
      >
        <input
          className="input"
          placeholder="Yer pirate name"
          maxLength={20}
          value={name}
          onChange={(e) => setName(e.target.value)}
          enterKeyHint="done"
        />
        <button className="btn btn-gold" onClick={onCreate} disabled={busy}>
          ⚓ Create a Crew
        </button>
        <div style={{ display: 'flex', gap: 10 }}>
          <input
            className="input code-input"
            placeholder="CODE"
            maxLength={4}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === 'Enter' && onJoin()}
            autoCapitalize="characters"
            autoCorrect="off"
            enterKeyHint="go"
          />
          <button className="btn btn-ghost" style={{ flexShrink: 0 }} onClick={onJoin} disabled={busy}>
            Join
          </button>
        </div>
      </motion.div>
    </div>
  );
}
