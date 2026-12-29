// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { describe, expect, it } from 'vitest';
import { HAIR_TYPES } from '../domain/hair';
import { createHairs, followHair, hasLoops, traceSpine, type LockPose } from './lock-fibers';
import { lockShapeAt } from './lock-shapes';

const hairs = createHairs(48);
const poseOf = (position: number): LockPose => ({
  shape: lockShapeAt(position),
  length: 900,
  scale: 1,
  hairs,
});

const pointsOf = (pose: LockPose) => {
  const spine = traceSpine(pose);
  const points: { x: number; y: number; isBehind: boolean; light: number }[] = [];
  for (const hair of hairs) {
    followHair(hair, spine, pose, (x, y, isBehind, light) =>
      points.push({ x, y, isBehind, light }),
    );
  }
  return points;
};

describe('mecha de muitos fios', () => {
  it('cabe na altura do desenho em todos os tipos, e nenhum some perto do outro', () => {
    const heights = HAIR_TYPES.map((type, index) => {
      const ys = pointsOf(poseOf(index)).map(({ y }) => y);
      const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
      expect(top, type).toBeGreaterThan(-100);
      expect(bottom, type).toBeLessThan(100);
      return bottom - top;
    });
    expect(Math.min(...heights) / Math.max(...heights)).toBeGreaterThan(0.6);
  });

  it('só põe fio atrás de fio onde existe laço', () => {
    for (const [index, type] of HAIR_TYPES.entries()) {
      const pose = poseOf(index);
      const someBehind = pointsOf(pose).some(({ isBehind }) => isBehind);
      expect(someBehind, type).toBe(hasLoops(pose.shape));
      expect(hasLoops(pose.shape), type).toBe(['3A', '3B', '3C', '4A'].includes(type));
    }
  });

  it('desencontra os fios no crespo e anda com eles juntos no ondulado', () => {
    // Espalhamento médio dos fios em volta do caminho comum, no meio da mecha.
    const scatterOf = (position: number) => {
      const pose = { ...poseOf(position), hairs };
      const spine = traceSpine(pose);
      const middle = spine.filter(({ x }) => x > 400 && x < 420);
      const ys: number[] = [];
      for (const hair of hairs) followHair(hair, middle, pose, (_x, y) => ys.push(y));
      const mean = ys.reduce((sum, y) => sum + y, 0) / ys.length;
      return Math.sqrt(ys.reduce((sum, y) => sum + (y - mean) ** 2, 0) / ys.length);
    };
    expect(scatterOf(8)).toBeGreaterThan(scatterOf(0) * 1.5);
  });

  it('é sempre a mesma mecha para o mesmo número de fios', () => {
    expect(createHairs(48)).toEqual(hairs);
    expect(pointsOf(poseOf(4))).toEqual(pointsOf(poseOf(4)));
  });
});
