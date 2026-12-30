// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { BookingRequest } from '../../src/domain/agenda';
import { findFirstSlot, type Slot } from '../../src/domain/availability';
import { HAIR_LENGTHS, HAIR_TYPES } from '../../src/domain/hair';
import { holidayOn } from '../../src/domain/holidays';
import { quoteServices } from '../../src/domain/quote';
import { addDays, eachDay, momentAt, mondayOf, type LocalDate } from '../../src/domain/salon-time';
import type { Professional } from '../../src/domain/catalog';
import { sampleCatalog } from '../../src/salon/demo/sample-catalog';
import { createLiveSalon } from '../../src/salon/live/live-salon';
import { STAFF_ID, connectAs, openTestDatabase, resetTestDatabase } from './salon-database';

const now = momentAt(new Date());
const range = { from: addDays(now.date, -1), to: addDays(now.date, 60) };
const [luzia, , , caique] = sampleCatalog.professionals as Professional[] as [
  Professional,
  Professional,
  Professional,
  Professional,
];
const hair = { type: '3B', length: 'medium' } as const;
const { minutes, priceInCents } = quoteServices(sampleCatalog.services.slice(0, 1), hair);

/** Da semana que vem em diante: longe do prazo de cancelar e em dia com almoço. */
function firstSlotWith(professional: Professional): Slot {
  const slot = findFirstSlot({
    ...sampleCatalog,
    professionals: [professional],
    rules: sampleCatalog.policy,
    busy: [],
    durationMinutes: minutes,
    now: { date: mondayOf(addDays(now.date, 9)), minute: 0 },
  });
  if (!slot) throw new Error('O catálogo de exemplo não tem horário livre.');
  return slot;
}

const slot = firstSlotWith(luzia);
const aRequest = (changes: Partial<BookingRequest> = {}): BookingRequest => ({
  contact: { name: 'Pessoa de Teste', phone: '(88) 90000-0000' },
  hair,
  serviceIds: ['corte'],
  slot,
  note: '',
  ...changes,
});

let postgres: PGlite;
let visitor: ReturnType<typeof createLiveSalon>;
let staff: ReturnType<typeof createLiveSalon>;

beforeAll(async () => {
  postgres = await openTestDatabase();
  visitor = createLiveSalon(connectAs(postgres), () => now);
  staff = createLiveSalon(connectAs(postgres, STAFF_ID), () => now);
}, 30_000);
beforeEach(() => resetTestDatabase(postgres));
afterAll(() => postgres.close());

const asVisitor = (sql: string) =>
  postgres.transaction(async (transaction) => {
    await transaction.exec('set local role anon');
    return transaction.query(sql);
  });

describe('o banco repete as regras do domínio', () => {
  it('começa com o mesmo catálogo da demonstração', async () => {
    expect(await visitor.loadCatalog()).toEqual(sampleCatalog);
  });

  it('chega ao mesmo tempo e preço para todo serviço em todo cabelo', async () => {
    const { rows } = await postgres.query<{ key: string; minutes: number; price: number }>(
      `select s.id || t || l as key, (q).minutes, (q).price_in_cents as price
       from public.services s, unnest($1::text[]) t, unnest($2::text[]) l,
         lateral (select salon_private.quote_services(array[s.id],
           jsonb_build_object('type', t, 'length', l)) as q) as quoted`,
      [HAIR_TYPES, HAIR_LENGTHS],
    );
    const fromDatabase = new Map(rows.map((row) => [row.key, [row.minutes, row.price]]));
    for (const service of sampleCatalog.services) {
      for (const type of HAIR_TYPES) {
        for (const length of HAIR_LENGTHS) {
          const quote = quoteServices([service], { type, length });
          const key = service.id + type + length;
          expect(fromDatabase.get(key), key).toEqual([quote.minutes, quote.priceInCents]);
        }
      }
    }
  });

  it('conhece os mesmos feriados por vinte anos', async () => {
    const { rows } = await postgres.query<{ day: LocalDate }>(
      `select day::date::text as day from generate_series('2026-01-01'::date, '2045-12-31', '1 day') day
       where salon_private.is_holiday(day::date) order by 1`,
    );
    const expected = eachDay('2026-01-01', '2045-12-31').filter((day) => holidayOn(day));
    expect(rows.map(({ day }) => day)).toEqual(expected);
  });
});

describe('marcar no banco', () => {
  it('refaz o tempo e o preço, sem confiar no que o navegador mandou', async () => {
    const forged = { ...aRequest(), priceInCents: 1, minutes: 15 };
    const booked = await visitor.booking.book(forged);
    expect(booked).toMatchObject({ priceInCents, endsAt: slot.startsAt + minutes });
    expect(booked.code).toMatch(/^[2-9A-HJKMNP-Z]{6}$/);
  });

  it('recusa o segundo pedido para o mesmo horário', async () => {
    const pedidos = [visitor.booking.book(aRequest()), visitor.booking.book(aRequest())];
    const results = await Promise.allSettled(pedidos);
    expect(results.map(({ status }) => status).toSorted()).toEqual(['fulfilled', 'rejected']);
    await expect(visitor.booking.book(aRequest())).rejects.toMatchObject({
      violation: 'slot-taken',
    });
  });

  it('trava o cruzamento na tabela, mesmo para quem escreve direto nela', async () => {
    await visitor.booking.book(aRequest());
    const overlapping = `insert into public.appointments
      (code, client_id, professional_id, service_ids, hair, date, starts_at, ends_at, price_in_cents, origin)
      select 'OUTRO2', client_id, professional_id, service_ids, hair, date,
        starts_at + 15, ends_at + 15, 1, 'panel' from public.appointments`;
    await expect(postgres.query(overlapping)).rejects.toMatchObject({
      code: '23P01',
      constraint: 'appointments_never_overlap',
    });
  });

  it.each([
    ['no almoço', { startsAt: 12 * 60 }],
    ['fora da jornada', { startsAt: 7 * 60 }],
    ['fora da grade de 15 minutos', { startsAt: slot.startsAt + 5 }],
    ['além do limite da agenda', { date: addDays(slot.date, 70) }],
    ['no passado', { date: addDays(slot.date, -28) }],
  ])('recusa horário %s', async (_name, change) => {
    const request = aRequest({ slot: { ...slot, ...change } });
    await expect(visitor.booking.book(request)).rejects.toMatchObject({ violation: 'slot-taken' });
  });

  it('recusa bloqueio por cima de cliente e marcação por cima de bloqueio', async () => {
    await visitor.booking.book(aRequest());
    const block = { ...slot, endsAt: slot.startsAt + 30, reason: 'Curso' };
    await expect(staff.staff.addBlock(block)).rejects.toMatchObject({
      violation: 'block-over-appointment',
    });

    const other = firstSlotWith(caique);
    await staff.staff.addBlock({ ...other, endsAt: other.startsAt + 30, reason: 'Curso' });
    await expect(visitor.booking.book(aRequest({ slot: other }))).rejects.toMatchObject({
      violation: 'slot-taken',
    });
  });

  it('remarca, cancela e devolve o horário para a agenda', async () => {
    const { code } = await visitor.booking.book(aRequest());
    const other = firstSlotWith(caique);
    const moved = await visitor.booking.reschedule(code, other);
    expect(moved).toMatchObject({ ...other, priceInCents });
    expect((await visitor.booking.cancel(code)).status).toBe('cancelled');
    expect(await visitor.booking.loadBusyPeriods(range)).toEqual([]);
    await expect(visitor.booking.cancel(code)).rejects.toMatchObject({
      violation: 'appointment-closed',
    });
  });

  it('fecha a mudança pelo site depois do prazo', async () => {
    const { code } = await visitor.booking.book(aRequest());
    const { policy } = sampleCatalog;
    await staff.staff.savePolicy({ ...policy, changeDeadlineMinutes: 90 * 24 * 60 });
    await expect(visitor.booking.cancel(code)).rejects.toMatchObject({
      violation: 'deadline-passed',
    });
  });
});

describe('o que o visitante não consegue ler', () => {
  beforeEach(async () => {
    await visitor.booking.book(aRequest({ note: 'Recado particular' }));
    await visitor.booking.joinWaitlist({
      contact: { name: 'Outra Pessoa', phone: '88900000001' },
      hair,
      serviceIds: ['corte'],
      professionalId: null,
      dates: [slot.date],
      periods: ['morning'],
    });
  });

  it.each(['clients', 'appointments', 'blocks', 'waitlist', 'staff'])(
    'não abre a tabela %s',
    async (table) => {
      await expect(asVisitor(`select * from public.${table}`)).rejects.toThrow('permission denied');
    },
  );

  it('vê o horário ocupado sem saber de quem é', async () => {
    expect(await visitor.booking.loadBusyPeriods(range)).toEqual([
      { ...slot, endsAt: slot.startsAt + minutes, kind: 'appointment' },
    ]);
  });

  it('não chama função da equipe', async () => {
    await expect(visitor.staff.loadRecords(range)).rejects.toThrow('permission denied');
    await expect(visitor.staff.book(aRequest())).rejects.toThrow('permission denied');
  });

  it('não muda preço nem se escreve na equipe', async () => {
    await expect(asVisitor('update public.services set base_price_in_cents = 1')).rejects.toThrow(
      'permission denied',
    );
    await expect(asVisitor(`insert into public.staff values ('${STAFF_ID}')`)).rejects.toThrow(
      'permission denied',
    );
  });

  it('conta que não é da equipe também não lê nem marca pelo painel', async () => {
    const stranger = createLiveSalon(
      connectAs(postgres, '00000000-0000-4000-8000-000000000002'),
      () => now,
    );
    expect(await stranger.staff.loadRecords(range)).toEqual({
      clients: [],
      appointments: [],
      blocks: [],
      waitlist: [],
    });
    await expect(stranger.staff.book(aRequest())).rejects.toThrow('only-staff');
  });
});

describe('o painel no banco', () => {
  it('recebe o que veio do site, com ficha, recado e lista de espera', async () => {
    await visitor.booking.book(aRequest({ note: 'Só as pontas' }));
    const { appointments, clients } = await staff.staff.loadRecords(range);
    expect(appointments).toMatchObject([{ ...slot, origin: 'site', note: 'Só as pontas' }]);
    expect(clients).toMatchObject([{ name: 'Pessoa de Teste', phone: '88900000000', hair }]);
  });

  it('encaixa quem estava na lista de espera e tira da fila', async () => {
    await visitor.booking.joinWaitlist({
      ...aRequest(),
      professionalId: null,
      dates: [slot.date],
      periods: ['morning'],
    });
    const { waitlist } = await staff.staff.loadRecords(range);
    await staff.staff.bookFromWaitlist(waitlist[0]?.id ?? '', slot);
    const after = await staff.staff.loadRecords(range);
    expect(after.waitlist).toEqual([]);
    expect(after.appointments).toMatchObject([{ ...slot, origin: 'waitlist' }]);
  });

  it('não pula etapa na situação do atendimento', async () => {
    await visitor.booking.book(aRequest());
    const id = (await staff.staff.loadRecords(range)).appointments[0]?.id ?? '';
    await expect(staff.staff.changeStatus(id, 'done')).rejects.toMatchObject({
      violation: 'transition-not-allowed',
    });
    await staff.staff.changeStatus(id, 'cancelled');
    expect(await visitor.booking.loadBusyPeriods(range)).toEqual([]);
  });

  it('salva serviço, equipe e fechamento, e o site passa a ver', async () => {
    const [service] = sampleCatalog.services;
    if (!service) throw new Error('Catálogo vazio.');
    const closure = { date: slot.date, reason: 'Recesso' };
    await staff.staff.saveService({ ...service, basePriceInCents: 9900 });
    await staff.staff.saveProfessional({ ...caique, isActive: false });
    await staff.staff.saveClosures([closure]);
    const catalog = await visitor.loadCatalog();
    expect(catalog.services[0]?.basePriceInCents).toBe(9900);
    expect(catalog.professionals.at(-1)?.isActive).toBe(false);
    expect(catalog.closures).toEqual([closure]);
    await expect(visitor.booking.book(aRequest())).rejects.toMatchObject({
      violation: 'slot-taken',
    });
  });
});
