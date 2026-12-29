// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { HAIR_TYPES, type HairType } from '../domain/hair';
import { clamp, mix, mixRatio } from './math';

/**
 * A forma de um fio em uma linha só, em unidades de desenho. A mesma conta faz os três cabelos: a
 * onda em S, o laço da mola vista de lado e a dobra em Z.
 */
export interface CurlShape {
  /** Quanto o fio avança a cada volta. */
  pitch: number;
  /** Altura da volta, do eixo até a ponta. */
  radius: number;
  /** Quanto a volta anda ao longo do eixo. Acima de pitch / (2π × radius) ela vira laço. */
  lean: number;
  /** Quanto a onda se dobra sobre si, como curva de rio. É o S do ondulado. */
  meander: number;
  /** De curva (0) a dobra em Z (1). */
  fold: number;
}

const SHAPE_BY_TYPE: Readonly<Record<HairType, CurlShape>> = {
  '2A': { pitch: 262, radius: 32, lean: 0, meander: 0.1, fold: 0 },
  '2B': { pitch: 214, radius: 46, lean: 0, meander: 0.26, fold: 0 },
  '2C': { pitch: 172, radius: 60, lean: 0.06, meander: 0.36, fold: 0 },
  '3A': { pitch: 118, radius: 64, lean: 0.58, meander: 0, fold: 0 },
  '3B': { pitch: 78, radius: 56, lean: 0.62, meander: 0, fold: 0 },
  '3C': { pitch: 50, radius: 44, lean: 0.62, meander: 0, fold: 0 },
  '4A': { pitch: 31, radius: 31, lean: 0.56, meander: 0, fold: 0 },
  '4B': { pitch: 27, radius: 25, lean: 0, meander: 0.05, fold: 0.9 },
  '4C': { pitch: 17, radius: 19, lean: 0, meander: 0, fold: 0.97 },
};

const LAST_POSITION = HAIR_TYPES.length - 1;

export function shapeOf(type: HairType): CurlShape {
  return SHAPE_BY_TYPE[type];
}

/** A forma em qualquer ponto da escala: 0 é o 2A, 8 é o 4C, 3,5 fica entre o 3A e o 3B. */
export function shapeAt(position: number): CurlShape {
  const clamped = clamp(position, 0, LAST_POSITION);
  const index = Math.min(Math.floor(clamped), LAST_POSITION - 1);
  const from = SHAPE_BY_TYPE[HAIR_TYPES[index] ?? '2A'];
  const to = SHAPE_BY_TYPE[HAIR_TYPES[index + 1] ?? '4C'];
  const amount = clamped - index;
  return {
    pitch: mixRatio(from.pitch, to.pitch, amount),
    radius: mixRatio(from.radius, to.radius, amount),
    lean: mix(from.lean, to.lean, amount),
    meander: mix(from.meander, to.meander, amount),
    fold: mix(from.fold, to.fold, amount),
  };
}
