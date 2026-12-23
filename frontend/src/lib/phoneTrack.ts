/**
 * The line on the phone dashboard. Seen from the side it passes under the train or the ferry; then it turns
 * towards you and becomes the lesson list. All numbers are pixels from the top left of the page.
 */
export const TRACK_TOP = 196;
/** Where the line runs down, next to the list. */
export const TRACK_X = 43;

const CURVE = 66;
/** On the far side the ground looks flatter. It opens up over the first pixels of the curve. */
const FLAT = 0.46;
const OPENING = 58;

const ease = (u: number) => u * u * (3 - 2 * u);
const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
const scaleAt = (y: number) => FLAT + (1 - FLAT) * ease(clamp(y / OPENING));

/** Distance on the screen for a distance on the ground: the integral of scaleAt. */
export function onScreen(y: number): number {
  if (y <= 0) return y * FLAT;
  const u = Math.min(y / OPENING, 1);
  return FLAT * y + (1 - FLAT) * (OPENING * (u ** 3 - u ** 4 / 2) + Math.max(y - OPENING, 0));
}

interface Place {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

interface Line {
  at: (distance: number) => Place;
  curveStart: number;
  curveEnd: number;
  /** The distance along the line of a height on the page. */
  distanceAt: (pageY: number) => number;
}

function line(width: number): Line {
  const right = width + 6;
  const center = TRACK_X + CURVE;
  const curveStart = right - center;
  const curveEnd = curveStart + (Math.PI * CURVE) / 2;
  return {
    curveStart,
    curveEnd,
    distanceAt: pageY => curveEnd + (pageY - TRACK_TOP - onScreen(CURVE)),
    at: distance => {
      if (distance < curveStart) return { x: right - distance, y: 0, dx: -1, dy: 0 };
      if (distance < curveEnd) {
        const angle = (distance - curveStart) / CURVE;
        return {
          x: center - CURVE * Math.sin(angle),
          y: CURVE * (1 - Math.cos(angle)),
          dx: -Math.cos(angle),
          dy: Math.sin(angle),
        };
      }
      return { x: TRACK_X, y: CURVE + distance - curveEnd, dx: 0, dy: 1 };
    },
  };
}

const flatness = (y: number) => (1 - scaleAt(y)) / (1 - FLAT);
const point = (x: number, y: number, up = 0) =>
  `${x.toFixed(1)} ${(TRACK_TOP + onScreen(y) - up * flatness(y)).toFixed(1)}`;

export interface TrainTrack {
  done: { sleepers: string; edges: string; rails: string };
  ahead: { sleepers: string; rails: string };
}

/** `mark` is the height of the lesson where the learner is, and `end` is where the line stops. */
export function trainTrack(width: number, mark: number, end: number): TrainTrack {
  const { at, curveStart, curveEnd, distanceAt } = line(width);
  const middle = distanceAt(mark);
  const last = distanceAt(end);

  let edges = '';
  const sleepers = { done: '', ahead: '' };
  for (let distance = 4; distance < last; distance += 12) {
    const { x, y, dx, dy } = at(distance);
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([along, across]) => ({
      x: x + dx * along * 2.5 - dy * across * 9.6,
      y: y + dy * along * 2.5 + dx * across * 9.6,
    }));
    const isDone = distance < middle;
    sleepers[isDone ? 'done' : 'ahead'] += `M${corners.map(corner => point(corner.x, corner.y)).join('L')}z`;

    if (isDone && flatness(y) > 0.03) {
      const [near] = [[corners[0], corners[1]], [corners[3], corners[2]]].sort((a, b) => b[0].y + b[1].y - a[0].y - a[1].y);
      const height = 3.4 * flatness(y) ** 2.2;
      const [from, to] = near;
      edges += `M${point(from.x, from.y)}L${point(to.x, to.y)}l0 ${height.toFixed(1)}`
        + `L${from.x.toFixed(1)} ${(TRACK_TOP + onScreen(from.y) + height).toFixed(1)}z`;
    }
  }

  const rail = (offset: number, from: number, to: number) => {
    const steps = Math.max(2, Math.floor((to - from) / 2));
    const points: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const distance = from + ((to - from) * i) / steps;
      const isCurve = distance > curveStart - 6 && distance < curveEnd + 6;
      if (i > 0 && i < steps && !isCurve) continue;
      const { x, y, dx, dy } = at(distance);
      points.push(point(x - dy * offset, y + dx * offset, 1.6));
    }
    return `M${points.join('L')}`;
  };
  const rails = (from: number, to: number) => rail(-6, from, to) + rail(6, from, to);

  return {
    done: { sleepers: sleepers.done, edges, rails: rails(0, middle) },
    ahead: { sleepers: sleepers.ahead, rails: middle < last ? rails(middle, last) : '' },
  };
}

export interface FerryTrack {
  wake: string;
  buoys: { x: number; y: number }[];
}

export function ferryTrack(width: number, mark: number, end: number): FerryTrack {
  const { at, curveStart, curveEnd, distanceAt } = line(width);
  const middle = distanceAt(mark);
  const last = distanceAt(end);
  const curveMiddle = (curveStart + curveEnd) / 2;
  const curveLength = curveEnd - curveStart;

  const points: string[] = [];
  const steps = Math.floor(middle / 2);
  for (let i = 0; i <= steps; i++) {
    const distance = (middle * i) / steps;
    const { x, y, dx, dy } = at(distance);
    // The waves are calmer in the curve, so the turn stays clean.
    const calm = 1 - 0.85 * Math.exp(-(((distance - curveMiddle) / (curveLength * 0.5)) ** 2));
    const wave = Math.sin(distance / 5.2) * 2.1 * calm;
    const top = TRACK_TOP + onScreen(y);
    points.push(`${(x + wave * dy).toFixed(1)} ${(top - wave * dx * 0.62).toFixed(1)}`);
  }

  const buoys: FerryTrack['buoys'] = [];
  for (let distance = middle + 16; distance < last - 2; distance += 16) {
    const { x, y } = at(distance);
    buoys.push({ x, y: TRACK_TOP + onScreen(y) });
  }
  return { wake: `M${points.join('L')}`, buoys };
}
