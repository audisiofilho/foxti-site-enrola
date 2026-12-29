// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMinutes,
  daysBetween,
  eachDay,
  instantOf,
  isLocalDate,
  minutesBetween,
  momentAt,
  mondayOf,
  weekdayOf,
  within,
} from './salon-time';

describe('relógio do salão', () => {
  it('mostra a hora de Fortaleza, seja qual for o fuso do instante', () => {
    expect(momentAt(new Date('2026-12-30T17:30:00Z'))).toEqual({ date: '2026-12-30', minute: 870 });
    expect(momentAt(new Date('2026-12-30T23:30:00+09:00'))).toEqual({
      date: '2026-12-30',
      minute: 690,
    });
  });

  it('ainda está no dia anterior quando já virou o dia em Londres', () => {
    expect(momentAt(new Date('2027-01-01T01:15:00Z'))).toEqual({
      date: '2026-12-31',
      minute: 1335,
    });
  });

  it('marca meia-noite como minuto zero do dia novo', () => {
    expect(momentAt(new Date('2026-12-31T03:00:00Z'))).toEqual({ date: '2026-12-31', minute: 0 });
  });

  it('volta do relógio do salão para o instante exato', () => {
    expect(instantOf({ date: '2026-12-30', minute: 870 }).toISOString()).toBe(
      '2026-12-30T17:30:00.000Z',
    );
    expect(instantOf({ date: '2026-12-31', minute: 1410 }).toISOString()).toBe(
      '2027-01-01T02:30:00.000Z',
    );
  });
});

describe('calendário do salão', () => {
  it('soma dias atravessando mês, ano e fevereiro bissexto', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('conta os dias entre duas datas', () => {
    expect(daysBetween('2026-12-29', '2027-01-05')).toBe(7);
    expect(daysBetween('2027-01-05', '2026-12-29')).toBe(-7);
  });

  it('mede a distância entre dois momentos em minutos, para frente e para trás', () => {
    const evening = { date: '2026-12-30', minute: 1380 } as const;
    const nextMorning = { date: '2026-12-31', minute: 540 } as const;
    expect(minutesBetween(evening, nextMorning)).toBe(600);
    expect(minutesBetween(nextMorning, evening)).toBe(-600);
  });

  it('soma minutos e vira o dia quando passa da meia-noite', () => {
    expect(addMinutes({ date: '2026-12-31', minute: 1380 }, 120)).toEqual({
      date: '2027-01-01',
      minute: 60,
    });
    expect(addMinutes({ date: '2027-01-01', minute: 30 }, -60)).toEqual({
      date: '2026-12-31',
      minute: 1410,
    });
  });

  it('sabe o dia da semana e a segunda-feira daquela semana', () => {
    expect(weekdayOf('2026-12-29')).toBe('tuesday');
    expect(mondayOf('2026-12-29')).toBe('2026-12-28');
    expect(mondayOf('2027-01-03')).toBe('2026-12-28');
    expect(mondayOf('2026-12-28')).toBe('2026-12-28');
  });

  it('lista os dias de uma ponta à outra', () => {
    expect(eachDay('2026-12-30', '2027-01-01')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
    expect(eachDay('2026-12-30', '2026-12-29')).toEqual([]);
  });

  it('recorta o período com as duas pontas incluídas', () => {
    const days = ['2026-12-27', '2026-12-28', '2027-01-03', '2027-01-04'] as const;
    const week = within(
      days.map((date) => ({ date })),
      { from: '2026-12-28', to: '2027-01-03' },
    );
    expect(week).toEqual([{ date: '2026-12-28' }, { date: '2027-01-03' }]);
  });

  it('recusa texto que parece data mas não existe no calendário', () => {
    expect(isLocalDate('2026-12-30')).toBe(true);
    expect(isLocalDate('2027-02-29')).toBe(false);
    expect(isLocalDate('30/12/2026')).toBe(false);
  });
});
