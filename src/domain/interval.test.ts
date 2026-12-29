// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { describe, expect, it } from 'vitest';
import { at } from './catalog.fixture';
import { overlaps, subtract } from './interval';

const span = (startsAt: number, endsAt: number) => ({ startsAt, endsAt });

describe('faixas do dia', () => {
  it('não cruza quando uma começa no minuto em que a outra termina', () => {
    expect(overlaps(span(at(9), at(10)), span(at(10), at(11)))).toBe(false);
    expect(overlaps(span(at(9), at(10, 1)), span(at(10), at(11)))).toBe(true);
  });

  it('corta a faixa em duas quando o buraco fica no meio', () => {
    expect(subtract([span(at(9), at(18))], span(at(12), at(13)))).toEqual([
      span(at(9), at(12)),
      span(at(13), at(18)),
    ]);
  });

  it('apara a ponta sem deixar sobra de zero minuto', () => {
    expect(subtract([span(at(9), at(12))], span(at(8), at(10)))).toEqual([span(at(10), at(12))]);
    expect(subtract([span(at(9), at(12))], span(at(9), at(12)))).toEqual([]);
  });

  it('não mexe nas faixas longe do buraco', () => {
    const intervals = [span(at(9), at(10)), span(at(15), at(16))];
    expect(subtract(intervals, span(at(11), at(12)))).toEqual(intervals);
  });
});
