// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

/** Sorteio com semente: o mesmo dia gera sempre o mesmo salão de exemplo. */
export interface Draw {
  /** De 0 a 1, sem chegar no 1. */
  next: () => number;
  chance(probability: number): boolean;
  integer(min: number, max: number): number;
  pick<T>(items: readonly T[]): T;
  pickWeighted<T>(items: readonly T[], weightOf: (item: T) => number): T;
}

export function createDraw(seed: number): Draw {
  let state = seed >>> 0;

  // Mulberry32: pequeno, rápido e bem espalhado para o tamanho que tem.
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
  const integer = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));

  const pick = <T>(items: readonly T[]): T => {
    const item = items[integer(0, items.length - 1)];
    if (item === undefined) throw new RangeError('Sorteio em lista vazia.');
    return item;
  };

  const pickWeighted = <T>(items: readonly T[], weightOf: (item: T) => number): T => {
    const total = items.reduce((sum, item) => sum + weightOf(item), 0);
    let target = next() * total;
    for (const item of items) {
      target -= weightOf(item);
      if (target < 0) return item;
    }
    return pick(items);
  };

  return { next, integer, pick, pickWeighted, chance: (probability) => next() < probability };
}
