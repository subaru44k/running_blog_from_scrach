export type Mode = 'side' | 'front';
export type Item = 'star' | 'rock' | 'storm' | 'bat';
export type Point = { x: number; y: number };
export type Marker = Point & { at: number; kind: Item; taken?: boolean };

// Each row is a cross-section of the sky. Stars trace a safe path through
// the gaps, with a second star between rows to lead into the next turn.
const rows = [
  ['...', '.*.', '...'], // Intro
  ['...', 'CCC', '.*.'],
  ['*..', '...', '.RR'],
  ['RR.', '..*', '...'],
  ['...', 'BB.', '*..'],
  ['..*', '...', 'C.C'],
  ['...', '.*.', 'R.R'],
  ['R.R', '..C', '*..'],
  ['...', 'B.B', '..*'],
  ['.*.', '...', 'RRR'],
  ['..C', '*..', 'R..'],
  ['.B.', 'B..', '..*'],
  ['*..', '.RR', '...'],
  ['RR.', '.*.', '..C'],
  ['..R', 'B..', '*..'],
  ['..*', 'CCC', '...'],
  ['R..', '..*', '.RR'],
  ['R.R', '.B.', '.*.'],
  ['*..', '...', 'CCC'],
  ['.RR', '.*.', 'RR.'],
];

const kinds: Record<string, Item> = { '*': 'star', C: 'storm', R: 'rock', B: 'bat' };
const spacing = 0.83;
export const finish = 42;
export const starCount = rows.length * 2;

function buildCourse(mode: Mode) {
  const items: Marker[] = [];
  let last = { x: 0, y: 0, at: 0 };
  let at = 2.6;
  for (const [index, row] of rows.entries()) {
    for (const [y, cells] of row.entries()) {
      for (const [x, cell] of [...cells].entries()) {
        if (cell === '.') continue;
        const item = { x: (x - 1) * spacing, y: (y - 1) * spacing, kind: kinds[cell], at };
        if (item.kind === 'star') {
          items.push({ at: (last.at + at) / 2, x: (last.x + item.x) / 2, y: (last.y + item.y) / 2, kind: 'star' });
          last = item;
        }
        items.push(item);
        // At the same height all lanes coincide in the side view.
        if (mode === 'side') break;
      }
    }
    at += index < 6 ? 2.3 : index < 13 ? 2 : 1.7;
  }
  return items.sort((a, b) => b.at - a.at);
}

export function newFlight(mode: Mode) {
  return { mode, time: 0, x: 0, y: 0, hearts: 3, stars: 0, immuneUntil: 0, items: buildCourse(mode) };
}

export type Flight = ReturnType<typeof newFlight>;
export const clamp = (value: number) => Math.max(-1, Math.min(1, value));

export function position(item: Marker, time: number): Point {
  const t = time * 3 + item.at;
  if (item.kind === 'bat') return { x: item.x + .32 * Math.sin(t), y: item.y + .16 * Math.cos(t) };
  if (item.kind === 'storm') return { x: item.x, y: item.y + .10 * Math.sin(t * .6) };
  return item;
}

export function advance(flight: Flight, dt: number, target: Point) {
  const step = (p: number, goal: number) => clamp(p + Math.max(-dt * 2.4, Math.min(goal - p, dt * 2.4)));
  flight.x = flight.mode === 'front' ? step(flight.x, target.x) : 0;
  flight.y = step(flight.y, target.y);
  flight.time = Math.min(finish, flight.time + dt);

  for (const item of flight.items) {
    const delta = item.at - flight.time;
    if (item.taken || Math.abs(delta) > .3) continue;
    const p = position(item, flight.time);
    const dx = flight.mode === 'front' ? flight.x - p.x : 0;
    const distance = Math.hypot(dx, flight.y - p.y, delta * (flight.mode === 'front' ? 3 : 1.6));
    if (item.kind === 'star') {
      if (distance > .44) continue;
      item.taken = true;
      flight.stars++;
      return item;
    }
    if (distance > .36 || flight.time < flight.immuneUntil) continue;
    item.taken = true;
    flight.hearts--;
    flight.immuneUntil = flight.time + 1.6;
    return item;
  }
}
