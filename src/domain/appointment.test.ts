// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { describe, expect, it } from 'vitest';
import { canClientChange, holdsTime, isLate, nextStatuses } from './appointment';
import { POLICY, at } from './catalog.fixture';
import { NOW, anAppointment } from './records.fixture';

const today = (changes: Parameters<typeof anAppointment>[0] = {}) =>
  anAppointment({ date: NOW.date, startsAt: at(14), endsAt: at(15), ...changes });

describe('situações do atendimento', () => {
  it('segue de confirmado a concluído, um passo de cada vez', () => {
    expect(nextStatuses(today(), NOW)).toContain('arrived');
    expect(nextStatuses(today({ status: 'arrived' }), NOW)).toContain('inService');
    expect(nextStatuses(today({ status: 'inService' }), NOW)).toContain('done');
    expect(nextStatuses(today(), NOW)).not.toContain('done');
  });

  it('não volta de concluído nem de cancelado', () => {
    expect(nextStatuses(today({ status: 'done' }), NOW)).toEqual([]);
    expect(nextStatuses(today({ status: 'cancelled' }), NOW)).toEqual([]);
  });

  it('deixa desfazer um toque errado em chegou e em atendimento', () => {
    expect(nextStatuses(today({ status: 'arrived' }), NOW)).toContain('confirmed');
    expect(nextStatuses(today({ status: 'inService' }), NOW)).toContain('arrived');
  });

  it('só aceita chegada no próprio dia', () => {
    expect(nextStatuses(anAppointment(), NOW)).toEqual(['cancelled']);
  });

  it('só aceita falta depois da hora marcada', () => {
    expect(nextStatuses(today(), NOW)).not.toContain('noShow');
    expect(nextStatuses(today(), { ...NOW, minute: at(14) })).toContain('noShow');
  });

  it('devolve o horário para a agenda na falta e no cancelamento', () => {
    expect(holdsTime({ status: 'noShow' })).toBe(false);
    expect(holdsTime({ status: 'cancelled' })).toBe(false);
    expect(holdsTime({ status: 'done' })).toBe(true);
  });
});

describe('prazo para a cliente mudar sozinha', () => {
  const tomorrowAtTen = anAppointment({ startsAt: at(10) });

  it('vale até o último minuto do prazo', () => {
    const deadline = { ...NOW, minute: at(22) };
    expect(canClientChange(tomorrowAtTen, POLICY, deadline)).toBe(true);
    expect(canClientChange(tomorrowAtTen, POLICY, { ...NOW, minute: at(22, 1) })).toBe(false);
  });

  it('não existe para quem já chegou, foi atendida ou cancelou', () => {
    for (const status of ['arrived', 'inService', 'done', 'noShow', 'cancelled'] as const) {
      expect(canClientChange({ ...tomorrowAtTen, status }, POLICY, NOW)).toBe(false);
    }
  });
});

describe('atraso', () => {
  it('só conta depois da tolerância', () => {
    expect(isLate(today(), POLICY, { ...NOW, minute: at(14, 15) })).toBe(false);
    expect(isLate(today(), POLICY, { ...NOW, minute: at(14, 16) })).toBe(true);
  });

  it('não conta para quem já chegou', () => {
    expect(isLate(today({ status: 'arrived' }), POLICY, { ...NOW, minute: at(15) })).toBe(false);
  });
});
