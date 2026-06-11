import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { useSk } from './store';
import Home from './screens/Home';
import Lobby from './screens/Lobby';
import Game from './screens/Game';

export default function App() {
  const screen = useSk((s) => s.screen);
  const error = useSk((s) => s.error);
  const setError = useSk((s) => s.setError);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 3200);
    return () => clearTimeout(t);
  }, [error, setError]);

  return (
    <>
      {screen === 'home' && <Home />}
      {screen === 'lobby' && <Lobby />}
      {screen === 'game' && <Game />}
      <AnimatePresence>
        {error && (
          <motion.div
            className="error-toast"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
