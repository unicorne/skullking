// React wrapper around the drop-in card visual system (cards/skull-king-cards.js).
// Renders the factory's HTML (foils, animated SVG parts) without its click-to-flip
// wiring, which would fight with tap-to-play. Particles are spawned locally.

import { memo, useEffect, useMemo, useRef } from 'react';
import { Card } from '../../shared/cards';
import '../cards/skull-king-cards.css';
import '../cards/skull-king-cards.js';
import type { SkCardSpec } from '../cards/skull-king-cards';

const SUIT_MAP: Record<string, SkCardSpec['suit']> = {
  green: 'parrot',
  yellow: 'treasure',
  purple: 'map',
  black: 'jollyroger',
};

// Factory pirate keys in the order of our pirate idx 0-4
// (Rosie D’Laney, Bendt the Bandit, Rascal of Roatan, Juanita Jade, Harry the Giant).
const PIRATE_KEYS = ['rosie', 'bendt', 'rascal', 'juanita', 'harry'];
const MERMAID_KEYS = ['sirena', 'alyra'];

function toSpec(card: Card): SkCardSpec {
  if (card.kind === 'suit') return { type: 'number', suit: SUIT_MAP[card.suit], rank: card.rank };
  switch (card.special) {
    case 'pirate':
      return { type: 'pirate', name: PIRATE_KEYS[card.idx % 5] };
    case 'mermaid':
      return { type: 'mermaid', name: MERMAID_KEYS[card.idx % 2] };
    case 'tigress':
      return { type: 'tigress' };
    case 'skullking':
      return { type: 'skullking' };
    case 'whale':
      return { type: 'whitewhale' };
    case 'kraken':
      return { type: 'kraken' };
    case 'loot':
    case 'escape':
      return { type: 'escape' };
  }
}

/** Spawn the factory's ambient particles (bubbles/dust/ink) inside one card. */
function spawnParticles(scope: HTMLElement) {
  scope.querySelectorAll<HTMLElement>('.sk-particles').forEach((box) => {
    if (box.dataset.filled) return;
    box.dataset.filled = '1';
    const kind = box.getAttribute('data-kind');
    for (let i = 0; i < 7; i++) {
      const s = document.createElement('span');
      const bubble = kind === 'bubble';
      const sz = bubble ? 3 + Math.random() * 5 : kind === 'dust' ? 1.5 + Math.random() * 2.5 : 2.5 + Math.random() * 4;
      s.style.width = `${sz}px`;
      s.style.height = `${sz}px`;
      s.style.left = `${8 + Math.random() * 84}%`;
      const d = (5 + Math.random() * 5).toFixed(2);
      s.style.animationDuration = `${d}s`;
      s.style.animationDelay = `${-Math.random() * parseFloat(d)}s`;
      if (bubble) {
        s.style.background =
          'radial-gradient(circle at 35% 30%, rgba(255,255,255,.95), rgba(180,220,240,.3) 60%, rgba(180,220,240,0))';
        s.style.boxShadow = '0 0 4px rgba(160,205,225,.5)';
      } else if (kind === 'dust') {
        s.style.background = 'rgba(235,205,120,.9)';
        s.style.boxShadow = '0 0 5px rgba(235,205,120,.7)';
      } else {
        s.style.background =
          'radial-gradient(circle at 35% 30%, rgba(255,210,140,.8), rgba(220,120,60,.25) 60%, rgba(220,120,60,0))';
        s.style.boxShadow = '0 0 4px rgba(255,180,90,.5)';
      }
      box.appendChild(s);
    }
  });
}

export const SkCard = memo(function SkCard({ card }: { card: Card }) {
  const ref = useRef<HTMLDivElement>(null);

  const html = useMemo(() => {
    let h = window.SkullKing.cardHTML(toSpec(card));
    // Loot plays as an escape; reuse the escape art with its own nameplate.
    if (card.kind === 'special' && card.special === 'loot') {
      h = h.replace('>Escape<', '>Loot<');
    }
    // Disable the idle float so cards sit exactly where the layout puts them.
    h = h.replace('class="sk-slot"', 'class="sk-slot sk-still"');
    return h;
  }, [card.id]);

  useEffect(() => {
    if (ref.current) spawnParticles(ref.current);
  }, [html]);

  return <div ref={ref} className="sk-host" dangerouslySetInnerHTML={{ __html: html }} />;
});

export const SkCardBack = memo(function SkCardBack() {
  const html = useMemo(() => {
    const h = window.SkullKing.cardHTML({ type: 'escape' });
    return h
      .replace('class="sk-slot"', 'class="sk-slot sk-still"')
      .replace('class="sk-flipper"', 'class="sk-flipper sk-flipped"');
  }, []);
  return <div className="sk-host" dangerouslySetInnerHTML={{ __html: html }} />;
});
