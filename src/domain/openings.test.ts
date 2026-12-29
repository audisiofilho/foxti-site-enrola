// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { describe, expect, it } from 'vitest';
import { bookAppointment } from './agenda';
import type { Appointment } from './appointment';
import { POLICY, aCatalog, at } from './catalog.fixture';
import { findOpenings, matchOpening } from './openings';
import { busyPeriods } from './records';
import {
  NOW,
  aRequest,
  aStamp,
  aWaitlistEntry,
  anAppointment,
  emptyRecords,
} from './records.fixture';
import { bookFromWaitlist, joinWaitlist, removeFromWaitlist } from './waitlist-agenda';

const catalog = aCatalog();
const THURSDAY = '2026-12-31';

const openingsOf = (appointments: Appointment[], now = NOW) =>
  findOpenings(
    appointments,
    catalog,
    { busy: busyPeriods({ appointments, blocks: [] }), closures: [] },
    now,
  );

/** Tarde da Ana: atendida até 14h, uma cancelada às 14h15 e a próxima às 17h. */
const cancelledAfternoon = [
  anAppointment({ id: 'before', startsAt: at(13), endsAt: at(14) }),
  anAppointment({ id: 'gone', startsAt: at(14, 15), endsAt: at(16), status: 'cancelled' }),
  anAppointment({ id: 'after', startsAt: at(17), endsAt: at(18) }),
];

describe('espaço que vagou', () => {
  it('mede o espaço inteiro, já com o respiro dos vizinhos', () => {
    expect(openingsOf(cancelledAfternoon)).toEqual([
      expect.objectContaining({
        professionalId: 'ana',
        date: THURSDAY,
        startsAt: at(14, 15),
        endsAt: at(16, 45),
      }),
    ]);
  });

  it('some quando alguém ocupa o lugar', () => {
    const filled = [
      ...cancelledAfternoon,
      anAppointment({ id: 'new', startsAt: at(14, 15), endsAt: at(16, 45) }),
    ];
    expect(openingsOf(filled)).toEqual([]);
  });

  it('some quando já não dá tempo de ninguém chegar', () => {
    const late = { date: THURSDAY, minute: at(15, 45) } as const;
    expect(openingsOf(cancelledAfternoon, late)).toEqual([]);
  });

  it('junta dois cancelamentos vizinhos em um espaço só', () => {
    const neighbours = [
      anAppointment({ id: 'x', startsAt: at(13), endsAt: at(14), status: 'cancelled' }),
      anAppointment({ id: 'y', startsAt: at(14, 15), endsAt: at(16), status: 'cancelled' }),
    ];
    const openings = openingsOf(neighbours);
    expect(openings).toHaveLength(1);
    expect(openings[0]?.releasedBy.map(({ id }) => id)).toEqual(['x', 'y']);
  });
});

describe('quem da lista cabe no espaço', () => {
  const [opening] = openingsOf(cancelledAfternoon);
  const idsThatFit = (...entries: ReturnType<typeof aWaitlistEntry>[]) =>
    opening ? matchOpening(opening, entries, catalog, NOW).map(({ entry }) => entry.id) : null;

  it('chama por ordem de chegada, não por ordem de cadastro', () => {
    const later = aWaitlistEntry({
      id: 'later',
      createdAt: { date: '2026-12-29', minute: at(15) },
    });
    const first = aWaitlistEntry({
      id: 'first',
      createdAt: { date: '2026-12-28', minute: at(18) },
    });
    expect(idsThatFit(later, first)).toEqual(['first', 'later']);
  });

  it('deixa de fora quem precisa de mais tempo que o espaço', () => {
    const long = aWaitlistEntry({ hair: { type: '4C', length: 'extraLong' } });
    const two = aWaitlistEntry({ serviceIds: ['cut', 'mask'] });
    expect(idsThatFit(long)).toEqual(['w1']);
    expect(idsThatFit(two)).toEqual([]);
  });

  it('respeita dia, período, pessoa preferida e o que ela faz', () => {
    expect(idsThatFit(aWaitlistEntry({ dates: ['2027-01-04'] }))).toEqual([]);
    expect(idsThatFit(aWaitlistEntry({ periods: ['morning'] }))).toEqual([]);
    expect(idsThatFit(aWaitlistEntry({ professionalId: 'bia' }))).toEqual([]);
    expect(idsThatFit(aWaitlistEntry({ professionalId: 'ana' }))).toEqual(['w1']);
  });

  it('sugere o primeiro começo que serve e ainda dá tempo de chegar', () => {
    const now = { date: THURSDAY, minute: at(13, 40) } as const;
    const [match] = opening ? matchOpening(opening, [aWaitlistEntry()], catalog, now) : [];
    expect(match?.slot.startsAt).toBe(at(14, 45));
    expect(match?.quote).toEqual({ minutes: 105, priceInCents: 11000 });
  });
});

describe('lista de espera', () => {
  const wish = {
    contact: { name: 'Marluce Viana', phone: '88900000002' },
    hair: { type: '4B', length: 'short' },
    serviceIds: ['cut'],
    professionalId: null,
    dates: [THURSDAY],
    periods: ['afternoon'],
  } as const;

  it('recusa pedido sem dia, sem período ou sem serviço', () => {
    for (const missing of [{ dates: [] }, { periods: [] }, { serviceIds: [] }]) {
      expect(() => joinWaitlist(emptyRecords, { ...wish, ...missing }, aStamp('w'))).toThrow(
        'waitlist-incomplete',
      );
    }
  });

  it('vira atendimento no espaço vago e sai da fila', () => {
    const { records, entry } = joinWaitlist(emptyRecords, wish, aStamp('w'));
    const slot = { date: THURSDAY, startsAt: at(14, 15), professionalId: 'ana' } as const;
    const booked = bookFromWaitlist(records, catalog, entry.id, slot, aStamp('novo'));

    expect(booked.appointment).toMatchObject({ origin: 'waitlist', clientId: entry.clientId });
    expect(booked.records.waitlist).toEqual([]);
    expect(booked.records.clients).toHaveLength(1);
  });

  it('continua na fila quando outra pessoa pegou o horário antes', () => {
    const joined = joinWaitlist(emptyRecords, wish, aStamp('w'));
    const taken = bookAppointment(
      joined.records,
      catalog,
      aRequest(),
      { origin: 'site', rules: POLICY },
      aStamp('rapida'),
    ).records;
    const slot = { date: THURSDAY, startsAt: at(14, 15), professionalId: 'ana' } as const;

    expect(() => bookFromWaitlist(taken, catalog, joined.entry.id, slot, aStamp('x'))).toThrow(
      'slot-taken',
    );
    expect(taken.waitlist).toHaveLength(1);
  });

  it('sai da fila quando desiste', () => {
    const { records, entry } = joinWaitlist(emptyRecords, wish, aStamp('w'));
    expect(removeFromWaitlist(records, entry.id).waitlist).toEqual([]);
  });
});
