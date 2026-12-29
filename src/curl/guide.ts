// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { CurlPoint } from './trace';

export interface Point {
  x: number;
  y: number;
}

/** O caminho que uma mecha segue: uma curva de Bézier medida em distância percorrida. */
export interface Guide {
  length: number;
  /** Lugar a certa distância do começo, com a direção perpendicular ao caminho. */
  at(distance: number): Point & { normalX: number; normalY: number };
}

const SAMPLES = 24;
const ORIGIN: Point = { x: 0, y: 0 };

export function createGuide(start: Point, pullA: Point, pullB: Point, end: Point): Guide {
  return guideThrough(
    Array.from({ length: SAMPLES + 1 }, (_, index) =>
      bezierAt(start, pullA, pullB, end, index / SAMPLES),
    ),
  );
}

/** Um caminho que passa por vários pontos, em linha reta de um ao outro. */
export function guideThrough(points: readonly Point[]): Guide {
  const distances = points.reduce<number[]>((walked, point, index) => {
    const previous = points[index - 1] ?? point;
    return [...walked, (walked.at(-1) ?? 0) + distanceBetween(previous, point)];
  }, []);
  const lastIndex = points.length - 1;

  return {
    length: distances.at(-1) ?? 0,
    at: (distance) => {
      const found = distances.findIndex((walked) => walked >= distance);
      const index = Math.max(found === -1 ? lastIndex : found, 1);
      const from = points[index - 1] ?? ORIGIN;
      const to = points[index] ?? ORIGIN;
      const walkedFrom = distances[index - 1] ?? 0;
      const span = Math.max((distances[index] ?? 0) - walkedFrom, 1e-6);
      const amount = (distance - walkedFrom) / span;
      return {
        x: from.x + (to.x - from.x) * amount,
        y: from.y + (to.y - from.y) * amount,
        normalX: -(to.y - from.y) / span,
        normalY: (to.x - from.x) / span,
      };
    },
  };
}

function distanceBetween(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** Deita um cacho reto em cima do caminho. `mirror` -1 enrola para o outro lado. */
export function bend(points: readonly CurlPoint[], guide: Guide, mirror: 1 | -1 = 1): Point[] {
  return points.map(({ x, y }) => {
    const place = guide.at(x);
    const across = y * mirror;
    return { x: place.x + place.normalX * across, y: place.y + place.normalY * across };
  });
}

function bezierAt(start: Point, pullA: Point, pullB: Point, end: Point, amount: number): Point {
  const rest = 1 - amount;
  const weigh = (axis: 'x' | 'y') =>
    rest ** 3 * start[axis] +
    3 * rest ** 2 * amount * pullA[axis] +
    3 * rest * amount ** 2 * pullB[axis] +
    amount ** 3 * end[axis];
  return { x: weigh('x'), y: weigh('y') };
}
