// Hand-crafted SVG card faces. Every card in the deck gets bespoke vector art:
// ornate gold frames, suit emblems, character portraits built from layered
// shapes and gradients. viewBox 200x280.

import { memo, useId } from 'react';
import { Card } from '../../shared/cards';

const GOLD = '#d9a441';
const GOLD_DARK = '#8a6420';
const GOLD_LIGHT = '#f3cf7a';
const PARCH = '#e8d9b0';

interface Palette {
  bg0: string; // gradient center
  bg1: string; // gradient edge
  trim: string;
  accent: string;
}

const SUIT_PAL: Record<string, Palette> = {
  green: { bg0: '#1d4a2c', bg1: '#0a1f10', trim: GOLD, accent: '#67d97f' },
  yellow: { bg0: '#6a4d12', bg1: '#2a1d05', trim: GOLD_LIGHT, accent: '#ffd45e' },
  purple: { bg0: '#46245e', bg1: '#180a22', trim: GOLD, accent: '#c08aef' },
  black: { bg0: '#23262e', bg1: '#06070b', trim: '#c9ced9', accent: '#8a93a8' },
};

const SPECIAL_PAL: Record<string, Palette> = {
  pirate: { bg0: '#5e1c1c', bg1: '#1d0606', trim: GOLD, accent: '#e8595c' },
  tigress: { bg0: '#6b3a0e', bg1: '#211003', trim: GOLD_LIGHT, accent: '#ff9d3b' },
  skullking: { bg0: '#2b2330', bg1: '#0a070d', trim: GOLD_LIGHT, accent: '#ffcf5c' },
  mermaid: { bg0: '#0e4a52', bg1: '#03181d', trim: '#9fe8e2', accent: '#52d8c9' },
  escape: { bg0: '#3a4a5c', bg1: '#131c26', trim: '#b8c6d6', accent: '#9db8d2' },
  loot: { bg0: '#5c4413', bg1: '#1f1604', trim: GOLD_LIGHT, accent: '#ffd45e' },
  kraken: { bg0: '#143a38', bg1: '#041212', trim: '#7fd6c2', accent: '#3ec9a7' },
  whale: { bg0: '#1c3f63', bg1: '#06121f', trim: '#aee0ff', accent: '#6fc3ff' },
};

/* ------------------------------------------------------------------ */
/* Emblems: stylized vector art, drawn centered at (0,0), scale ~ 1.    */
/* ------------------------------------------------------------------ */

function Skull({ color = PARCH, scale = 1 }: { color?: string; scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      <path
        d="M0,-34 C-22,-34 -34,-19 -34,-2 C-34,9 -28,16 -22,20 L-22,32 C-22,36 -19,38 -15,38 L15,38 C19,38 22,36 22,32 L22,20 C28,16 34,9 34,-2 C34,-19 22,-34 0,-34 Z"
        fill={color}
      />
      <ellipse cx="-12" cy="-2" rx="8" ry="9.5" fill="#10100f" />
      <ellipse cx="12" cy="-2" rx="8" ry="9.5" fill="#10100f" />
      <path d="M0,8 L-5,18 L5,18 Z" fill="#10100f" />
      <g fill="#10100f">
        <rect x="-13" y="27" width="4.5" height="11" rx="2" />
        <rect x="-5.5" y="27" width="4.5" height="12" rx="2" />
        <rect x="2" y="27" width="4.5" height="12" rx="2" />
        <rect x="9.5" y="27" width="4.5" height="11" rx="2" />
      </g>
    </g>
  );
}

function Crown({ color = GOLD, scale = 1, y = 0 }: { color?: string; scale?: number; y?: number }) {
  return (
    <g transform={`translate(0 ${y}) scale(${scale})`}>
      <path
        d="M-30,2 L-30,-16 L-17,-6 L0,-22 L17,-6 L30,-16 L30,2 C30,5 27,7 24,7 L-24,7 C-27,7 -30,5 -30,2 Z"
        fill={color}
        stroke={GOLD_DARK}
        strokeWidth="1.5"
      />
      <circle cx="-17" cy="-2" r="2.6" fill="#a31f2b" />
      <circle cx="0" cy="-6" r="3" fill="#1f6e4a" />
      <circle cx="17" cy="-2" r="2.6" fill="#1f3f8a" />
    </g>
  );
}

function CrossedSwords({ color = '#cfd6e2', scale = 1 }: { color?: string; scale?: number }) {
  const sword = (
    <g>
      <path d="M-2.6,-38 L2.6,-38 L1.8,18 L-1.8,18 Z" fill={color} />
      <path d="M0,-46 L4.6,-37 L-4.6,-37 Z" fill={color} />
      <rect x="-9" y="17" width="18" height="5" rx="2.4" fill={GOLD} />
      <rect x="-3" y="22" width="6" height="12" rx="2.6" fill={GOLD_DARK} />
      <circle cx="0" cy="36" r="3.4" fill={GOLD} />
    </g>
  );
  return (
    <g transform={`scale(${scale})`}>
      <g transform="rotate(35)">{sword}</g>
      <g transform="rotate(-35)">{sword}</g>
    </g>
  );
}

function Parrot({ pal, scale = 1 }: { pal: Palette; scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      {/* tail */}
      <path d="M4,12 C2,30 -6,46 -20,54 C-8,52 6,46 12,32 Z" fill="#2e9e52" />
      <path d="M8,12 C9,28 4,44 -6,54 C6,50 16,40 18,26 Z" fill="#1f7a3d" />
      {/* body */}
      <path d="M-6,-12 C-20,-6 -24,10 -16,22 C-10,31 2,34 10,28 C18,22 20,8 14,-2 C9,-10 1,-15 -6,-12 Z" fill="#3fbf66" />
      {/* wing */}
      <path d="M-4,0 C-12,6 -13,18 -6,24 C0,29 9,27 12,20 C8,22 0,20 -2,14 C-4,8 -2,3 -4,0 Z" fill="#2e8c4a" />
      {/* head */}
      <circle cx="2" cy="-22" r="14" fill="#46cf72" />
      <circle cx="7" cy="-25" r="3" fill="#10100f" />
      <circle cx="8" cy="-26" r="1" fill="#fff" opacity="0.8" />
      {/* beak */}
      <path d="M14,-28 C24,-30 28,-24 24,-18 C21,-13 15,-12 12,-14 C16,-17 17,-22 14,-28 Z" fill={GOLD_LIGHT} />
      <path d="M13,-15 C17,-13 21,-13 23,-15 C21,-9 14,-8 11,-11 Z" fill={GOLD} />
      {/* perch */}
      <rect x="-22" y="32" width="44" height="4" rx="2" fill={GOLD_DARK} />
    </g>
  );
}

function Chest({ scale = 1 }: { scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      <path d="M-30,-8 C-30,-22 30,-22 30,-8 L30,-2 L-30,-2 Z" fill="#7a4b1d" />
      <path d="M-30,-8 C-30,-22 30,-22 30,-8" fill="none" stroke="#5a350f" strokeWidth="3" />
      <rect x="-30" y="-2" width="60" height="28" rx="3" fill="#8a5722" />
      <rect x="-30" y="-2" width="60" height="6" fill="#6b3f14" />
      {/* straps */}
      <rect x="-18" y="-19" width="6" height="45" fill={GOLD_DARK} />
      <rect x="12" y="-19" width="6" height="45" fill={GOLD_DARK} />
      {/* lock */}
      <rect x="-6" y="-6" width="12" height="14" rx="2.5" fill={GOLD} />
      <circle cx="0" cy="-1" r="2.4" fill="#3a2705" />
      {/* coins spilling */}
      <circle cx="-24" cy="-14" r="4" fill={GOLD_LIGHT} />
      <circle cx="-17" cy="-18" r="3.4" fill={GOLD} />
      <circle cx="22" cy="-16" r="3.6" fill={GOLD_LIGHT} />
    </g>
  );
}

function TreasureMap({ pal, scale = 1 }: { pal: Palette; scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      <path
        d="M-28,-30 C-18,-34 -8,-28 0,-31 C10,-34 18,-29 28,-32 L26,28 C16,32 8,27 0,30 C-10,33 -18,28 -28,31 Z"
        fill={PARCH}
      />
      <path d="M-28,-30 C-18,-34 -8,-28 0,-31 L0,30 C-10,33 -18,28 -28,31 Z" fill="#dcc89a" />
      <path
        d="M-20,18 C-12,12 -14,4 -6,0 C2,-4 6,-10 14,-14"
        fill="none"
        stroke="#a33"
        strokeWidth="2.4"
        strokeDasharray="5 4"
        strokeLinecap="round"
      />
      <path d="M14,-20 L22,-10 M22,-20 L14,-10" stroke="#a31f2b" strokeWidth="3.6" strokeLinecap="round" />
      <circle cx="-18" cy="20" r="3" fill="none" stroke="#36546e" strokeWidth="2" />
      {/* compass rose */}
      <g transform="translate(-14 -18)">
        <path d="M0,-8 L2,-2 L8,0 L2,2 L0,8 L-2,2 L-8,0 L-2,-2 Z" fill="#36546e" />
      </g>
    </g>
  );
}

function JollyRoger({ scale = 1 }: { scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      <g transform="rotate(18 0 0)">
        <rect x="-3" y="-34" width="5" height="72" rx="2" fill="#6b4a23" />
        <path d="M2,-34 L44,-26 L2,-6 Z" fill="#15161c" stroke="#2c2f3a" strokeWidth="1.6" />
        <g transform="translate(20 -20) scale(0.28)">
          <Skull color="#dfe3ea" />
        </g>
      </g>
    </g>
  );
}

function PiratePortrait({ idx = 0, scale = 1 }: { idx?: number; scale?: number }) {
  // Five pirates, differentiated by hat/bandana/eye-patch/beard color combos.
  const skins = ['#caa27a', '#a9774e', '#caa27a', '#8c5a33', '#caa27a'];
  const hats = ['#252830', '#7a1f25', '#1d3a5e', '#3c2a52', '#23402a'];
  const skin = skins[idx % 5];
  const hat = hats[idx % 5];
  const bandana = idx % 2 === 1;
  return (
    <g transform={`scale(${scale})`}>
      {/* shoulders */}
      <path d="M-30,38 C-30,20 -14,14 0,14 C14,14 30,20 30,38 Z" fill={hat} />
      <path d="M-12,20 L0,32 L12,20 L12,14 L-12,14 Z" fill="#e8e2d2" />
      {/* head */}
      <circle cx="0" cy="-6" r="20" fill={skin} />
      {/* eyes / patch */}
      {idx % 3 === 1 ? (
        <g>
          <rect x="-16" y="-12" width="32" height="3" fill="#15161c" transform="rotate(-8)" />
          <circle cx="-7" cy="-9" r="5.4" fill="#15161c" />
          <circle cx="8" cy="-8" r="2.6" fill="#15161c" />
        </g>
      ) : (
        <g>
          <circle cx="-7" cy="-8" r="2.6" fill="#15161c" />
          <circle cx="8" cy="-8" r="2.6" fill="#15161c" />
        </g>
      )}
      {/* beard / smirk */}
      {idx % 2 === 0 ? (
        <path d="M-12,0 C-12,14 12,14 12,0 C12,10 6,16 0,16 C-6,16 -12,10 -12,0 Z" fill="#3a2a1c" />
      ) : (
        <path d="M-6,4 C-2,8 4,8 8,4" fill="none" stroke="#15161c" strokeWidth="2" strokeLinecap="round" />
      )}
      {/* headwear */}
      {bandana ? (
        <g>
          <path d="M-21,-14 C-18,-30 18,-30 21,-14 C8,-20 -8,-20 -21,-14 Z" fill={hat} />
          <path d="M19,-16 C26,-12 30,-4 26,2 L20,-8 Z" fill={hat} />
          <circle cx="-10" cy="-22" r="1.6" fill={GOLD_LIGHT} />
          <circle cx="2" cy="-24" r="1.6" fill={GOLD_LIGHT} />
        </g>
      ) : (
        <g>
          <path d="M-26,-16 C-20,-36 20,-36 26,-16 C12,-26 -12,-26 -26,-16 Z" fill={hat} />
          <path d="M-30,-14 C-10,-22 10,-22 30,-14 C12,-16 -12,-16 -30,-14 Z" fill={hat} />
          <circle cx="0" cy="-26" r="3" fill={GOLD} />
        </g>
      )}
      {/* earring */}
      <circle cx="-19" cy="2" r="3" fill="none" stroke={GOLD} strokeWidth="1.8" />
    </g>
  );
}

function SkullKingArt({ scale = 1 }: { scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      {/* fiery aura */}
      <circle cx="0" cy="-2" r="40" fill="url(#skGlow)" opacity="0.5" />
      <g transform="translate(0 4)">
        <Skull color="#e8e3d4" />
      </g>
      <Crown color={GOLD} y={-32} scale={1.05} />
      {/* crossed swords behind */}
      <g transform="translate(0 8) scale(0.9)" opacity="0.9">
        <path d="M-46,30 L-14,-6 M46,30 L14,-6" stroke="#aab3c4" strokeWidth="5" strokeLinecap="round" />
        <path d="M-50,36 L-42,24 M50,36 L42,24" stroke={GOLD} strokeWidth="6" strokeLinecap="round" />
      </g>
    </g>
  );
}

function MermaidArt({ pal, scale = 1 }: { pal: Palette; scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      {/* moon */}
      <circle cx="18" cy="-26" r="13" fill="#f5ecd2" opacity="0.85" />
      <circle cx="23" cy="-29" r="11" fill={pal.bg0} />
      {/* tail */}
      <path
        d="M-6,2 C-2,16 6,24 2,38 C12,34 18,24 14,12 C24,16 26,28 22,38 C34,30 36,12 24,2 C16,-4 2,-6 -6,2 Z"
        fill="#2da895"
      />
      <path d="M-2,6 C2,14 8,18 8,26" fill="none" stroke="#1d7a6b" strokeWidth="2" strokeLinecap="round" />
      {/* torso */}
      <path d="M-14,-26 C-18,-12 -14,0 -6,4 C-2,-6 -2,-16 -6,-26 Z" fill="#caa27a" transform="rotate(14)" />
      {/* head */}
      <circle cx="-12" cy="-30" r="9" fill="#caa27a" />
      {/* hair flowing */}
      <path
        d="M-20,-36 C-26,-28 -28,-14 -22,-4 C-26,-16 -22,-26 -16,-38 C-22,-40 -26,-38 -20,-36 Z"
        fill="#8a2f3c"
      />
      <path d="M-12,-39 C-22,-38 -28,-28 -26,-16 C-30,-30 -24,-42 -10,-40 Z" fill="#a53b49" />
      {/* arm */}
      <path d="M-8,-22 C0,-20 8,-22 14,-28" fill="none" stroke="#caa27a" strokeWidth="4.6" strokeLinecap="round" />
      {/* sparkles */}
      <g fill="#bff0e8" opacity="0.9">
        <circle cx="-28" cy="6" r="1.4" />
        <circle cx="28" cy="-8" r="1.4" />
        <circle cx="-20" cy="22" r="1.2" />
      </g>
    </g>
  );
}

function EscapeShip({ pal, scale = 1 }: { pal: Palette; scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      {/* waves */}
      <path
        d="M-38,26 C-28,20 -20,30 -10,26 C0,22 8,30 18,26 C28,22 34,28 40,25 L40,38 L-38,38 Z"
        fill="#27425c"
      />
      {/* hull */}
      <path d="M-26,12 L26,12 L18,26 L-18,26 Z" fill="#5a3a1c" />
      <path d="M-26,12 L26,12 L24,16 L-24,16 Z" fill="#6e4a26" />
      {/* mast + sails */}
      <rect x="-1.6" y="-34" width="3.2" height="46" fill="#4a3014" />
      <path d="M2,-32 L26,-8 L2,-8 Z" fill="#e8e2d2" />
      <path d="M-2,-30 L-22,-8 L-2,-8 Z" fill="#d6cdb8" />
      {/* white flag */}
      <path d="M2,-34 L18,-30 L2,-26 Z" fill="#f5f2ea" />
    </g>
  );
}

function TigressArt({ scale = 1 }: { scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      {/* shoulders */}
      <path d="M-28,38 C-28,22 -13,15 0,15 C13,15 28,22 28,38 Z" fill="#5e1c1c" />
      {/* head */}
      <circle cx="0" cy="-4" r="19" fill="#caa27a" />
      {/* eyes */}
      <path d="M-12,-8 C-9,-11 -4,-11 -2,-8" fill="none" stroke="#15161c" strokeWidth="2" strokeLinecap="round" />
      <circle cx="-7" cy="-6" r="2.4" fill="#15161c" />
      <circle cx="8" cy="-6" r="2.4" fill="#15161c" />
      {/* lips */}
      <path d="M-5,6 C-1,9 3,9 7,6" fill="none" stroke="#8a2330" strokeWidth="2.4" strokeLinecap="round" />
      {/* tricorn hat with tiger stripes */}
      <path d="M-26,-12 C-18,-34 18,-34 26,-12 C10,-24 -10,-24 -26,-12 Z" fill="#202230" />
      <path d="M-30,-10 C-10,-20 10,-20 30,-10 C12,-12 -12,-12 -30,-10 Z" fill="#2b2e40" />
      <g stroke="#ff9d3b" strokeWidth="2.4" strokeLinecap="round">
        <path d="M-14,-24 L-10,-18" />
        <path d="M-4,-27 L-2,-20" />
        <path d="M8,-26 L10,-19" />
      </g>
      {/* hair */}
      <path d="M-19,-8 C-24,2 -22,12 -16,18 C-20,8 -20,0 -16,-10 Z" fill="#2c1a10" />
      <path d="M19,-8 C24,2 22,12 16,18 C20,8 20,0 16,-10 Z" fill="#2c1a10" />
      {/* earrings */}
      <circle cx="-17" cy="4" r="2.6" fill="none" stroke={GOLD} strokeWidth="1.6" />
      <circle cx="17" cy="4" r="2.6" fill="none" stroke={GOLD} strokeWidth="1.6" />
      {/* dagger */}
      <g transform="translate(22 26) rotate(-24)">
        <path d="M0,-12 L3,0 L0,2 L-3,0 Z" fill="#cfd6e2" />
        <rect x="-5" y="1" width="10" height="3" rx="1.4" fill={GOLD} />
      </g>
    </g>
  );
}

function KrakenArt({ pal, scale = 1 }: { pal: Palette; scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      {/* head */}
      <path d="M0,-34 C-18,-34 -26,-18 -24,-4 C-22,6 -14,12 0,12 C14,12 22,6 24,-4 C26,-18 18,-34 0,-34 Z" fill="#1f7a68" />
      <circle cx="-9" cy="-14" r="5" fill="#0c2926" />
      <circle cx="9" cy="-14" r="5" fill="#0c2926" />
      <circle cx="-8" cy="-15" r="1.6" fill="#9fe8d8" />
      <circle cx="10" cy="-15" r="1.6" fill="#9fe8d8" />
      {/* tentacles */}
      <g fill="none" stroke="#1f7a68" strokeWidth="7" strokeLinecap="round">
        <path d="M-20,4 C-32,12 -34,26 -26,36" />
        <path d="M-8,10 C-12,22 -8,32 -14,40" />
        <path d="M8,10 C12,22 8,32 14,40" />
        <path d="M20,4 C32,12 34,26 26,36" />
      </g>
      <g fill="none" stroke="#2da895" strokeWidth="3" strokeLinecap="round" opacity="0.8">
        <path d="M-26,36 C-24,30 -26,24 -24,20" />
        <path d="M26,36 C24,30 26,24 24,20" />
      </g>
      {/* suckers */}
      <g fill="#9fe8d8" opacity="0.65">
        <circle cx="-29" cy="22" r="1.6" />
        <circle cx="-27" cy="30" r="1.6" />
        <circle cx="29" cy="22" r="1.6" />
        <circle cx="27" cy="30" r="1.6" />
      </g>
    </g>
  );
}

function WhaleArt({ pal, scale = 1 }: { pal: Palette; scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      {/* spout */}
      <g stroke="#bfe3ff" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.9">
        <path d="M-8,-34 C-10,-40 -10,-44 -8,-48" />
        <path d="M-4,-34 C-4,-42 -2,-46 2,-50" />
        <path d="M0,-34 C2,-40 6,-44 10,-46" />
      </g>
      {/* body */}
      <path
        d="M-36,6 C-30,-18 -8,-30 12,-22 C30,-15 38,2 30,14 C20,28 -8,30 -24,20 C-32,15 -38,11 -36,6 Z"
        fill="#d6ecf8"
      />
      <path d="M-36,6 C-24,10 -2,12 30,14 C20,28 -8,30 -24,20 C-32,15 -38,11 -36,6 Z" fill="#b8d8ea" />
      {/* fluke */}
      <path d="M28,8 C38,4 44,8 46,16 C40,14 36,16 32,20 C30,16 28,12 28,8 Z" fill="#d6ecf8" />
      {/* eye + mouth */}
      <circle cx="-22" cy="2" r="2.6" fill="#16344a" />
      <path d="M-34,8 C-28,11 -18,12 -10,11" fill="none" stroke="#8ab4cc" strokeWidth="1.8" strokeLinecap="round" />
      {/* scar */}
      <path d="M2,-20 L8,-14 M8,-20 L2,-14" stroke="#9cc4da" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  );
}

function LootArt({ scale = 1 }: { scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      <Chest scale={0.9} />
      <g fill={GOLD_LIGHT} stroke={GOLD_DARK} strokeWidth="0.8">
        <circle cx="-30" cy="24" r="5" />
        <circle cx="-20" cy="28" r="5" />
        <circle cx="28" cy="26" r="5" />
        <circle cx="34" cy="20" r="4.4" />
      </g>
      {/* gem */}
      <path d="M30,-2 L36,4 L30,10 L24,4 Z" fill="#52d8c9" stroke="#1d7a6b" strokeWidth="1" />
    </g>
  );
}

/* ------------------------------------------------------------------ */

const SUIT_EMBLEM: Record<string, (pal: Palette) => JSX.Element> = {
  green: (pal) => <Parrot pal={pal} />,
  yellow: () => <Chest />,
  purple: (pal) => <TreasureMap pal={pal} />,
  black: () => <JollyRoger />,
};

const SUIT_NAME: Record<string, string> = {
  green: 'PARROT',
  yellow: 'TREASURE',
  purple: 'MAP',
  black: 'JOLLY ROGER',
};

function specialArt(c: Card & { kind: 'special' }, pal: Palette): JSX.Element {
  switch (c.special) {
    case 'pirate':
      return <PiratePortrait idx={c.idx} />;
    case 'tigress':
      return <TigressArt />;
    case 'skullking':
      return <SkullKingArt />;
    case 'mermaid':
      return <MermaidArt pal={pal} />;
    case 'escape':
      return <EscapeShip pal={pal} />;
    case 'loot':
      return <LootArt />;
    case 'kraken':
      return <KrakenArt pal={pal} />;
    case 'whale':
      return <WhaleArt pal={pal} />;
  }
}

function specialTitle(c: Card & { kind: 'special' }): string {
  switch (c.special) {
    case 'pirate':
      return c.name ?? 'Pirate';
    case 'tigress':
      return 'Tigress';
    case 'skullking':
      return 'Skull King';
    case 'mermaid':
      return c.idx === 0 ? 'Sirena' : 'Alyra';
    case 'escape':
      return 'Escape';
    case 'loot':
      return 'Loot';
    case 'kraken':
      return 'Kraken';
    case 'whale':
      return 'White Whale';
  }
}

export const CardFace = memo(function CardFace({ card }: { card: Card }) {
  const uid = useId().replace(/[:]/g, '');
  const pal = card.kind === 'suit' ? SUIT_PAL[card.suit] : SPECIAL_PAL[card.special];
  const bgId = `bg-${uid}`;
  const glowId = `glow-${uid}`;

  return (
    <svg viewBox="0 0 200 280" className="card-svg" aria-label={card.id}>
      <defs>
        <radialGradient id={bgId} cx="50%" cy="38%" r="75%">
          <stop offset="0%" stopColor={pal.bg0} />
          <stop offset="100%" stopColor={pal.bg1} />
        </radialGradient>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={pal.accent} stopOpacity="0.5" />
          <stop offset="100%" stopColor={pal.accent} stopOpacity="0" />
        </radialGradient>
        {card.kind === 'special' && card.special === 'skullking' && (
          <radialGradient id="skGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffb84d" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#ffb84d" stopOpacity="0" />
          </radialGradient>
        )}
      </defs>

      {/* card body */}
      <rect x="3" y="3" width="194" height="274" rx="14" fill={`url(#${bgId})`} stroke={GOLD_DARK} strokeWidth="2" />
      {/* inner frame */}
      <rect
        x="10"
        y="10"
        width="180"
        height="260"
        rx="10"
        fill="none"
        stroke={pal.trim}
        strokeWidth="1.6"
        opacity="0.85"
      />
      {/* corner flourishes */}
      <g stroke={pal.trim} strokeWidth="1.6" fill="none" opacity="0.8">
        <path d="M18,30 C18,20 20,18 30,18" />
        <path d="M182,30 C182,20 180,18 170,18" />
        <path d="M18,250 C18,260 20,262 30,262" />
        <path d="M182,250 C182,260 180,262 170,262" />
      </g>

      {card.kind === 'suit' ? (
        <g>
          {/* rank corners */}
          <text x="24" y="46" className="card-rank" fill={pal.trim}>
            {card.rank}
          </text>
          <g transform="rotate(180 100 140)">
            <text x="24" y="46" className="card-rank" fill={pal.trim}>
              {card.rank}
            </text>
          </g>
          {/* emblem glow */}
          <circle cx="100" cy="128" r="62" fill={`url(#${glowId})`} />
          <g transform="translate(100 128) scale(1.15)">{SUIT_EMBLEM[card.suit](pal)}</g>
          {/* suit banner */}
          <g>
            <path d="M52,224 L148,224 L142,238 L58,238 Z" fill="#00000055" stroke={pal.trim} strokeWidth="1" />
            <text x="100" y="234.5" textAnchor="middle" className="card-suitname" fill={pal.trim}>
              {SUIT_NAME[card.suit]}
            </text>
          </g>
          {/* big rank watermark */}
          <text x="100" y="80" textAnchor="middle" className="card-bigrank" fill={pal.trim} opacity="0.18">
            {card.rank}
          </text>
          {card.rank === 14 && (
            <g transform="translate(100 52)">
              <path
                d="M0,-7 L1.9,-2.2 L7,-2.2 L3,1 L4.5,6 L0,3 L-4.5,6 L-3,1 L-7,-2.2 L-1.9,-2.2 Z"
                fill={GOLD_LIGHT}
              />
            </g>
          )}
        </g>
      ) : (
        <g>
          {/* art glow */}
          <circle cx="100" cy="120" r="64" fill={`url(#${glowId})`} />
          <g transform="translate(100 122) scale(1.25)">{specialArt(card, pal)}</g>
          {/* title banner */}
          <g>
            <path
              d="M34,222 L166,222 L158,242 L42,242 Z"
              fill="#00000066"
              stroke={pal.trim}
              strokeWidth="1.2"
            />
            <text x="100" y="237" textAnchor="middle" className="card-title" fill={pal.trim}>
              {specialTitle(card)}
            </text>
          </g>
          {/* small icon top-left to read fanned cards */}
          <g transform="translate(28 36) scale(0.34)">{specialArt(card, pal)}</g>
        </g>
      )}
    </svg>
  );
});

export const CardBack = memo(function CardBack() {
  return (
    <svg viewBox="0 0 200 280" className="card-svg">
      <defs>
        <radialGradient id="cb-bg" cx="50%" cy="40%" r="80%">
          <stop offset="0%" stopColor="#3a2417" />
          <stop offset="100%" stopColor="#160c06" />
        </radialGradient>
      </defs>
      <rect x="3" y="3" width="194" height="274" rx="14" fill="url(#cb-bg)" stroke={GOLD_DARK} strokeWidth="2" />
      <rect x="12" y="12" width="176" height="256" rx="10" fill="none" stroke={GOLD} strokeWidth="1.4" opacity="0.7" />
      <rect x="18" y="18" width="164" height="244" rx="8" fill="none" stroke={GOLD} strokeWidth="0.8" opacity="0.45" />
      {/* compass rose */}
      <g transform="translate(100 140)" opacity="0.95">
        <circle r="54" fill="none" stroke={GOLD} strokeWidth="1.2" opacity="0.5" />
        <circle r="44" fill="none" stroke={GOLD} strokeWidth="0.8" opacity="0.4" />
        <g fill={GOLD}>
          <path d="M0,-52 L7,-10 L0,-16 L-7,-10 Z" opacity="0.9" />
          <path d="M0,52 L7,10 L0,16 L-7,10 Z" opacity="0.9" />
          <path d="M-52,0 L-10,7 L-16,0 L-10,-7 Z" opacity="0.9" />
          <path d="M52,0 L10,7 L16,0 L10,-7 Z" opacity="0.9" />
        </g>
        <g transform="scale(0.62)">
          <Skull color={GOLD_LIGHT} />
        </g>
        <Crown color={GOLD} y={-26} scale={0.62} />
      </g>
      <text x="100" y="52" textAnchor="middle" className="card-backtitle" fill={GOLD}>
        SKULL KING
      </text>
      <text x="100" y="248" textAnchor="middle" className="card-backtitle" fill={GOLD} transform="rotate(180 100 244)">
        SKULL KING
      </text>
    </svg>
  );
});
