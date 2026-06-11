// Tiny synthesized sound effects via WebAudio — no asset files needed.

let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null;
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

// Unlock audio on the first user gesture (mobile browsers require it).
if (typeof window !== 'undefined') {
  const unlock = () => {
    ac();
    window.removeEventListener('pointerdown', unlock);
  };
  window.addEventListener('pointerdown', unlock);
}

function tone(
  freq: number,
  start: number,
  dur: number,
  type: OscillatorType = 'sine',
  gain = 0.08,
  glideTo?: number
) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + start;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function noise(start: number, dur: number, gain = 0.05) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + start;
  const len = Math.ceil(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t0);
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 1800;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}

export const sfx = {
  /** card snapped onto the table */
  play() {
    noise(0, 0.09, 0.07);
    tone(190, 0, 0.08, 'triangle', 0.05);
  },
  /** it's your turn */
  turn() {
    tone(660, 0, 0.12, 'sine', 0.06);
    tone(880, 0.1, 0.16, 'sine', 0.05);
  },
  /** bid locked */
  bid() {
    tone(440, 0, 0.1, 'triangle', 0.06);
    tone(550, 0.08, 0.12, 'triangle', 0.05);
  },
  /** trick won by someone */
  trick() {
    tone(520, 0, 0.1, 'sine', 0.05);
    tone(660, 0.09, 0.12, 'sine', 0.05);
    tone(780, 0.18, 0.18, 'sine', 0.045);
  },
  /** kraken / whale chaos */
  beast() {
    tone(160, 0, 0.5, 'sawtooth', 0.05, 60);
    noise(0.05, 0.3, 0.04);
  },
  /** round scored */
  round() {
    [523, 659, 784].forEach((f, i) => tone(f, i * 0.1, 0.22, 'triangle', 0.05));
  },
  /** game over fanfare */
  fanfare() {
    [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.3, 'triangle', 0.06));
  },
};
