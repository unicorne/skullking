// Shared table geometry: every player gets an angle around an oval table.
// Me at the bottom; everyone else spread around the far rim from lower-left
// (195°) across the top to lower-right (-15°).

export function seatAngle(playerIdx: number, myIdx: number, count: number): number {
  const rel = (((playerIdx - myIdx) % count) + count) % count;
  if (rel === 0) return -Math.PI / 2; // me: bottom center
  const slots = count - 1;
  const t = slots === 1 ? 0.5 : (rel - 1) / (slots - 1);
  const deg = 195 - 210 * t;
  return (deg * Math.PI) / 180;
}

/** Seat chip position as percentages of the table container. */
export function seatPos(playerIdx: number, myIdx: number, count: number) {
  const a = seatAngle(playerIdx, myIdx, count);
  return {
    left: `${50 + Math.cos(a) * 36}%`,
    top: `${50 - Math.sin(a) * 38}%`,
  };
}

/** Played-card offset (px from table center) toward the owner's seat. */
export function trickOffset(playerIdx: number, myIdx: number, count: number) {
  const a = seatAngle(playerIdx, myIdx, count);
  return {
    x: Math.cos(a) * 72,
    y: -Math.sin(a) * 46,
    rot: Math.cos(a) * 9,
  };
}
