// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { HAIR_TYPES, type HairType } from '../domain/hair';
import { clamp, mix, mixRatio } from './math';

/** A forma da mecha grande, feita de muitos fios, em unidades de desenho. */
export interface LockShape {
  /** Quanto o fio avança a cada volta. */
  pitch: number;
  /** Altura da volta, do eixo até a ponta. */
  radius: number;
  /** Quanto a volta anda ao longo do eixo. É o que fecha o laço. */
  lean: number;
  /** Quanto a onda se dobra sobre si, como curva de rio. */
  meander: number;
  /** Meia grossura da mecha. */
  thickness: number;
  /** Os fios andam em gomos: quanto cada gomo fica longe do centro e a grossura dele. */
  clumpDistance: number;
  clumpWidth: number;
  /** Quanto um gomo se desencontra do outro, em radianos de volta. É o volume do crespo. */
  disorder: number;
  /** Ondulação larga da mecha inteira, e o comprimento dela. */
  sway: number;
  swayWave: number;
}

/** No ondulado e no cacheado os gomos andam colados; no crespo cada um é um cordãozinho solto. */
const TOGETHER = { clumpDistance: 0.68, clumpWidth: 0.4 };

const SHAPE_BY_TYPE: Readonly<Record<HairType, LockShape>> = {
  '2A': {
    ...{ pitch: 262, radius: 30, lean: 0, meander: 0.08 },
    ...{ thickness: 12, disorder: 0.06, sway: 9, swayWave: 700, ...TOGETHER },
  },
  '2B': {
    ...{ pitch: 214, radius: 44, lean: 0, meander: 0.24 },
    ...{ thickness: 11.4, disorder: 0.07, sway: 9, swayWave: 660, ...TOGETHER },
  },
  '2C': {
    ...{ pitch: 172, radius: 57, lean: 0.06, meander: 0.33 },
    ...{ thickness: 10.8, disorder: 0.08, sway: 9, swayWave: 620, ...TOGETHER },
  },
  '3A': {
    ...{ pitch: 122, radius: 62, lean: 0.6, meander: 0 },
    ...{ thickness: 10, disorder: 0.09, sway: 10, swayWave: 600, ...TOGETHER },
  },
  '3B': {
    ...{ pitch: 82, radius: 54, lean: 0.64, meander: 0 },
    ...{ thickness: 8.8, disorder: 0.12, sway: 14, swayWave: 560, ...TOGETHER },
  },
  '3C': {
    ...{ pitch: 53, radius: 42, lean: 0.64, meander: 0 },
    ...{ thickness: 7.6, disorder: 0.18, sway: 21, swayWave: 520, ...TOGETHER },
  },
  '4A': {
    ...{ pitch: 31, radius: 25, lean: 0.6, meander: 0 },
    ...{ thickness: 11, disorder: 0.6, sway: 28, swayWave: 480 },
    ...{ clumpDistance: 0.72, clumpWidth: 0.3 },
  },
  '4B': {
    ...{ pitch: 19, radius: 9.5, lean: 0, meander: 0.12 },
    ...{ thickness: 27, disorder: 2.2, sway: 24, swayWave: 440 },
    ...{ clumpDistance: 0.86, clumpWidth: 0.12 },
  },
  '4C': {
    ...{ pitch: 13, radius: 6.5, lean: 0, meander: 0.1 },
    ...{ thickness: 34, disorder: 3, sway: 24, swayWave: 420 },
    ...{ clumpDistance: 0.88, clumpWidth: 0.1 },
  },
};

const LAST_POSITION = HAIR_TYPES.length - 1;

/** A mecha em qualquer ponto da escala: 0 é o 2A, 8 é o 4C. */
export function lockShapeAt(position: number): LockShape {
  const clamped = clamp(position, 0, LAST_POSITION);
  const index = Math.min(Math.floor(clamped), LAST_POSITION - 1);
  const from = SHAPE_BY_TYPE[HAIR_TYPES[index] ?? '2A'];
  const to = SHAPE_BY_TYPE[HAIR_TYPES[index + 1] ?? '4C'];
  const amount = clamped - index;
  return {
    pitch: mixRatio(from.pitch, to.pitch, amount),
    radius: mixRatio(from.radius, to.radius, amount),
    thickness: mixRatio(from.thickness, to.thickness, amount),
    clumpDistance: mix(from.clumpDistance, to.clumpDistance, amount),
    clumpWidth: mix(from.clumpWidth, to.clumpWidth, amount),
    lean: mix(from.lean, to.lean, amount),
    meander: mix(from.meander, to.meander, amount),
    disorder: mix(from.disorder, to.disorder, amount),
    sway: mix(from.sway, to.sway, amount),
    swayWave: mix(from.swayWave, to.swayWave, amount),
  };
}
