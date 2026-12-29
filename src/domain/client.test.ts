// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { describe, expect, it } from 'vitest';
import { createBookingCode, isBookingCode, normalizeBookingCode } from './booking-code';
import {
  contactProblems,
  isSameClient,
  normalizePhone,
  searchKey,
  summarizeClient,
} from './client';
import { anAppointment } from './records.fixture';

describe('contato da cliente', () => {
  it('aceita o telefone do jeito que a pessoa digitar', () => {
    expect(normalizePhone('(88) 90000-0001')).toBe('88900000001');
    expect(normalizePhone('+55 88 90000 0001')).toBe('88900000001');
  });

  it('não confunde o DDD 55, do Rio Grande do Sul, com o código do Brasil', () => {
    expect(normalizePhone('(55) 90000-0001')).toBe('55900000001');
  });

  it('aponta o campo que falta arrumar', () => {
    expect(contactProblems({ name: 'Jô', phone: '88900000001' })).toEqual([]);
    expect(contactProblems({ name: 'J.', phone: '88900000001' })).toEqual(['name']);
    expect(contactProblems({ name: 'Jaqueline', phone: '900000001' })).toEqual(['phone']);
    expect(contactProblems({ name: ' ', phone: '' })).toEqual(['name', 'phone']);
  });

  it('separa mãe e filha que marcam do mesmo telefone, e duas pessoas de mesmo nome', () => {
    const mother = { name: 'Antônia Lopes', phone: '88900000001' };
    expect(isSameClient(mother, { name: 'antonia lopes', phone: '88900000001' })).toBe(true);
    expect(isSameClient(mother, { name: 'Clara Lopes', phone: '88900000001' })).toBe(false);
    expect(isSameClient(mother, { ...mother, phone: '88900000002' })).toBe(false);
  });

  it('busca sem ligar para acento e maiúscula', () => {
    expect(searchKey('  Antônia CONCEIÇÃO ')).toBe('antonia conceicao');
  });
});

describe('histórico da cliente', () => {
  it('conta visitas, faltas e gasto, e separa a última visita da próxima', () => {
    const history = [
      anAppointment({ id: 'next', date: '2027-01-05' }),
      anAppointment({ id: 'last', date: '2026-12-10', status: 'done', priceInCents: 9000 }),
      anAppointment({ id: 'first', date: '2026-10-02', status: 'done', priceInCents: 5000 }),
      anAppointment({ id: 'missed', date: '2026-11-07', status: 'noShow' }),
      anAppointment({ id: 'other', clientId: 'c2', status: 'done' }),
    ];
    const summary = summarizeClient('c1', history);
    expect(summary).toMatchObject({ visits: 2, noShows: 1, spentInCents: 14000 });
    expect(summary.last?.id).toBe('last');
    expect(summary.next?.id).toBe('next');
  });
});

describe('código da marcação', () => {
  it('usa só letras e números que não se confundem', () => {
    expect(createBookingCode(() => 0)).toBe('222222');
    expect(createBookingCode(() => 0.999999)).toBe('ZZZZZZ');
    expect(isBookingCode(createBookingCode(() => 0.5))).toBe(true);
  });

  it('entende o código com traço, espaço e minúscula', () => {
    expect(normalizeBookingCode(' k7m-4xq ')).toBe('K7M4XQ');
    expect(isBookingCode('K7M4XQ')).toBe(true);
    expect(isBookingCode('K7M4X0')).toBe(false);
    expect(isBookingCode('K7M4X')).toBe(false);
  });
});
