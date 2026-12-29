// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { describe, expect, it } from 'vitest';
import { closureOn, easterOf, holidayOn, nextOpenDay, previousOpenDay } from './holidays';

describe('feriados', () => {
  it('acerta a Páscoa, da mais cedo à mais tarde', () => {
    expect(easterOf(2026)).toBe('2026-04-05');
    expect(easterOf(2027)).toBe('2027-03-28');
    expect(easterOf(2008)).toBe('2008-03-23');
    expect(easterOf(2038)).toBe('2038-04-25');
  });

  it('acha a Sexta-feira Santa dois dias antes da Páscoa', () => {
    expect(holidayOn('2026-04-03')?.reason).toBe('Sexta-feira Santa');
    expect(holidayOn('2027-03-26')?.reason).toBe('Sexta-feira Santa');
    expect(holidayOn('2027-04-02')).toBeNull();
  });

  it('conhece os feriados nacionais e o do Ceará', () => {
    expect(holidayOn('2027-01-01')?.reason).toBe('Ano-Novo');
    expect(holidayOn('2027-03-25')?.reason).toBe('Data Magna do Ceará');
    expect(holidayOn('2026-11-20')?.reason).toBe('Consciência Negra');
  });

  it('deixa o Carnaval aberto, porque é ponto facultativo', () => {
    expect(closureOn('2027-02-09', [])).toBeNull();
  });
});

describe('dias em que o salão não abre', () => {
  it('fecha aos domingos', () => {
    expect(closureOn('2027-01-03', [])?.reason).toBe('Domingo');
  });

  it('acha o dia aberto antes e depois, pulando feriado e domingo', () => {
    expect(nextOpenDay('2026-12-31', [])).toBe('2027-01-02');
    expect(nextOpenDay('2027-01-02', [])).toBe('2027-01-04');
    expect(previousOpenDay('2027-01-04', [])).toBe('2027-01-02');
  });

  it('fecha nos dias que o próprio salão marcou', () => {
    const saintJoseph = { date: '2027-03-19', reason: 'São José' } as const;
    expect(closureOn('2027-03-19', [saintJoseph])).toEqual(saintJoseph);
    expect(closureOn('2027-03-18', [saintJoseph])).toBeNull();
  });
});
