// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { HAIR_TYPES, type HairType } from '../domain/hair';

/**
 * A forma de um fio, em unidades de desenho. A mesma conta faz os três cabelos: a onda em S, o laço
 * da mola vista de lado e a dobra em Z.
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
  /** Meia largura da mecha. */
  spread: number;
  /** Ondulação larga da mecha inteira, para o crespo ocupar tanto espaço quanto o cacheado. */
  drift: number;
  driftWave: number;
  /** Quanto os fios se soltam uns dos outros. */
  looseness: number;
}

/** Em cada linha: avanço e raio, a volta, a mecha e a ondulação larga. Medidas ajustadas no olho. */
const SHAPE_BY_TYPE: Readonly<Record<HairType, CurlShape>> = {
  '2A': shape([262, 32], { meander: 0.1 }, [11, 0.55], [8, 640]),
  '2B': shape([214, 46], { meander: 0.26 }, [10.6, 0.5], [8, 620]),
  '2C': shape([172, 60], { meander: 0.36, lean: 0.06 }, [10, 0.46], [8, 600]),
  '3A': shape([118, 64], { lean: 0.58 }, [9.4, 0.4], [10, 600]),
  '3B': shape([78, 56], { lean: 0.62 }, [8, 0.34], [14, 560]),
  '3C': shape([50, 44], { lean: 0.62 }, [6.2, 0.3], [22, 520]),
  '4A': shape([31, 31], { lean: 0.56 }, [4.4, 0.26], [32, 480]),
  '4B': shape([27, 25], { fold: 0.9, meander: 0.05 }, [4.2, 0.26], [38, 440]),
  '4C': shape([17, 19], { fold: 0.97 }, [3, 0.3], [46, 400]),
};

const LAST_POSITION = HAIR_TYPES.length - 1;

export function shapeOf(type: HairType): CurlShape {
  return SHAPE_BY_TYPE[type];
}

/** A forma em qualquer ponto da escala: 0 é o 2A, 8 é o 4C, 3,5 fica entre o 3A e o 3B. */
export function shapeAt(position: number): CurlShape {
  const clamped = Math.min(Math.max(position, 0), LAST_POSITION);
  const index = Math.min(Math.floor(clamped), LAST_POSITION - 1);
  const from = SHAPE_BY_TYPE[HAIR_TYPES[index] ?? '2A'];
  const to = SHAPE_BY_TYPE[HAIR_TYPES[index + 1] ?? '4C'];
  const amount = clamped - index;
  return {
    pitch: mixRatio(from.pitch, to.pitch, amount),
    radius: mixRatio(from.radius, to.radius, amount),
    spread: mixRatio(from.spread, to.spread, amount),
    lean: mix(from.lean, to.lean, amount),
    meander: mix(from.meander, to.meander, amount),
    fold: mix(from.fold, to.fold, amount),
    drift: mix(from.drift, to.drift, amount),
    driftWave: mix(from.driftWave, to.driftWave, amount),
    looseness: mix(from.looseness, to.looseness, amount),
  };
}

export function mix(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

/** Mistura por proporção: o meio entre 20 e 80 é 40. É como o olho compara tamanhos. */
function mixRatio(from: number, to: number, amount: number): number {
  return from * (to / from) ** amount;
}

function shape(
  [pitch, radius]: [pitch: number, radius: number],
  { lean = 0, meander = 0, fold = 0 }: Partial<Pick<CurlShape, 'lean' | 'meander' | 'fold'>>,
  [spread, looseness]: [spread: number, looseness: number],
  [drift, driftWave]: [drift: number, driftWave: number],
): CurlShape {
  return { pitch, radius, lean, meander, fold, spread, looseness, drift, driftWave };
}
