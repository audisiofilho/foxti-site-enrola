// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { describe, expect, it } from 'vitest';
import { aService } from './catalog.fixture';
import { HAIR_LENGTHS, HAIR_TYPES, familyOf } from './hair';
import { SLOT_MINUTES, quoteService, quoteServices } from './quote';

describe('tempo e preço de um serviço', () => {
  const cut = aService();

  it('parte do tempo e do preço base no 2A curto', () => {
    expect(quoteService(cut, { type: '2A', length: 'short' })).toEqual({
      minutes: 60,
      priceInCents: 9000,
    });
  });

  it('soma o acréscimo inteiro no 4C e o do comprimento, e arredonda para cima', () => {
    // 60 da base + 45 do comprimento + 40 do tipo = 145, que vira 150 na grade.
    expect(quoteService(cut, { type: '4C', length: 'extraLong' })).toEqual({
      minutes: 150,
      priceInCents: 15000,
    });
  });

  it('dá ao 3B metade do acréscimo do 4C', () => {
    // 60 + 15 + 20 = 95, que vira 105.
    expect(quoteService(cut, { type: '3B', length: 'medium' }).minutes).toBe(105);
  });

  it('não arredonda quando a conta já cai na grade', () => {
    const exact = aService({ extraMinutesAtTightestCurl: 0 });
    expect(quoteService(exact, { type: '4C', length: 'medium' }).minutes).toBe(75);
  });

  it('cobra o mesmo de ondulado, cacheado e crespo no mesmo comprimento', () => {
    for (const length of HAIR_LENGTHS) {
      const prices = HAIR_TYPES.map((type) => quoteService(cut, { type, length }).priceInCents);
      expect(new Set(prices).size).toBe(1);
    }
  });

  it('nunca diminui o tempo quando o cabelo fecha a curva ou cresce', () => {
    const rows = HAIR_LENGTHS.map((length) =>
      HAIR_TYPES.map((type) => quoteService(cut, { type, length }).minutes),
    );
    for (const row of rows) expect(row).toEqual(row.toSorted((a, b) => a - b));
    for (const [index] of HAIR_TYPES.entries()) {
      const column = rows.map((row) => row[index] ?? 0);
      expect(column).toEqual(column.toSorted((a, b) => a - b));
    }
  });
});

describe('soma de vários serviços', () => {
  it('bate com a soma dos valores que a lista mostra, um a um', () => {
    const services = [
      aService({ baseMinutes: 50 }),
      aService({ id: 'mask', baseMinutes: 35, basePriceInCents: 5500 }),
    ];
    const hair = { type: '4A', length: 'medium' } as const;
    const shown = services.map((service) => quoteService(service, hair));
    const total = quoteServices(services, hair);

    expect(total.minutes).toBe(shown.reduce((sum, quote) => sum + quote.minutes, 0));
    expect(total.priceInCents).toBe(shown.reduce((sum, quote) => sum + quote.priceInCents, 0));
    expect(total.minutes % SLOT_MINUTES).toBe(0);
  });

  it('é zero quando nada foi escolhido', () => {
    expect(quoteServices([], { type: '3A', length: 'short' })).toEqual({
      minutes: 0,
      priceInCents: 0,
    });
  });
});

describe('famílias de cabelo', () => {
  it('separa a escala em ondulado, cacheado e crespo', () => {
    expect(HAIR_TYPES.map(familyOf)).toEqual([
      ...['wavy', 'wavy', 'wavy'],
      ...['curly', 'curly', 'curly'],
      ...['coily', 'coily', 'coily'],
    ]);
  });
});
