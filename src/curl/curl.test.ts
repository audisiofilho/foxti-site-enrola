// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { describe, expect, it } from 'vitest';
import { HAIR_TYPES, familyOf, type HairType } from '../domain/hair';
import { curlLine } from './curl-path';
import { shapeAt, shapeOf } from './shapes';
import type { Point } from './guide';
import { traceCurl } from './trace';

const LENGTH = 900;
const strandOf = (type: HairType) => traceCurl(shapeOf(type), { length: LENGTH });

/** O fio volta para trás no eixo? Só o laço e o S bem fechado fazem isso. */
const goesBackwards = (points: Point[]) =>
  points.some((point, index) => point.x < (points[index - 1]?.x ?? point.x));

const crossesItself = (points: Point[]) => {
  const cross = (a: Point, b: Point, c: Point) =>
    (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  return points.some((a, i) => {
    const b = points[i + 1];
    if (!b) return false;
    return points.slice(i + 2, i + 60).some((c, j) => {
      const d = points[i + j + 3];
      return d && cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0;
    });
  });
};

describe('desenho da mecha', () => {
  it('faz onda aberta no 2, laço que se cruza no 3 e dobra sem laço no 4B e no 4C', () => {
    for (const type of HAIR_TYPES) {
      const hasLoop = familyOf(type) === 'curly' || type === '4A';
      expect(crossesItself(strandOf(type)), type).toBe(hasLoop);
    }
    expect(goesBackwards(strandOf('2A'))).toBe(false);
  });

  it('dá a todos os tipos a mesma altura no desenho pequeno', () => {
    const heights = HAIR_TYPES.map((type) => {
      const line = curlLine(type, { length: 300, height: 10, strokeWidth: 2 });
      const ys = [...line.matchAll(/ (-?[\d.]+)/g)].map(([, y]) => Number(y));
      return Math.max(...ys) - Math.min(...ys);
    });
    expect(Math.min(...heights) / Math.max(...heights)).toBeGreaterThan(0.85);
  });

  it('fecha mais voltas no mesmo comprimento conforme a escala avança', () => {
    const pitches = HAIR_TYPES.map((type) => shapeOf(type).pitch);
    expect(pitches).toEqual(pitches.toSorted((a, b) => b - a));
  });

  it('passa por cada tipo sem salto ao arrastar de ponta a ponta', () => {
    for (const [index, type] of HAIR_TYPES.entries()) expect(shapeAt(index)).toEqual(shapeOf(type));
    for (let position = 0; position < 8; position += 0.01) {
      const change = shapeAt(position + 0.01).pitch / shapeAt(position).pitch;
      expect(Math.abs(1 - change)).toBeLessThan(0.02);
    }
    expect(shapeAt(-3)).toEqual(shapeOf('2A'));
    expect(shapeAt(99)).toEqual(shapeOf('4C'));
  });

  it('sai reto da palavra e volta a ser linha reta quando pedem', () => {
    const points = traceCurl(shapeOf('3B'), {
      ...{ length: LENGTH, openOver: 200, closeOver: 150, tipRadius: 0 },
    });
    expect(points[0]).toEqual({ x: 0, y: -0 });
    expect(Math.abs(points.at(-1)?.y ?? 99)).toBeLessThan(0.1);
    expect(Math.max(...points.map(({ y }) => Math.abs(y)))).toBeGreaterThan(40);
  });

  it('não borra no tamanho pequeno: a volta nunca fica mais fina que o traço', () => {
    const path = curlLine('4C', { length: 60, height: 5, strokeWidth: 1.5 });
    const xs = [...path.matchAll(/[ML](-?[\d.]+)/g)].map(([, x]) => Number(x));
    const zigzags = 60 / (1.5 * 3.3);
    expect(Math.max(...xs)).toBeLessThanOrEqual(61);
    expect(xs.length).toBeLessThan(zigzags * 40);
  });
});
