// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { describe, expect, it } from 'vitest';
import {
  STAFF_SLOT_RULES,
  addBlock,
  assertClientCanChange,
  bookAppointment,
  changeStatus,
  rescheduleAppointment,
  type BookingTerms,
} from './agenda';
import { holdsTime } from './appointment';
import { POLICY, aCatalog, aProfessional, aService, at } from './catalog.fixture';
import { HAIR_LENGTHS, HAIR_TYPES } from './hair';
import { overlaps } from './interval';
import type { SalonRecords } from './records';
import { NOW, aRequest, aStamp, anAppointment, emptyRecords } from './records.fixture';
import { SalonRuleError, type RuleViolation } from './rule-error';

const FROM_SITE: BookingTerms = { origin: 'site', rules: POLICY };
const FROM_PANEL: BookingTerms = { origin: 'panel', rules: STAFF_SLOT_RULES };
const catalog = aCatalog();

const violationOf = (action: () => unknown): RuleViolation | null => {
  try {
    action();
    return null;
  } catch (error) {
    if (error instanceof SalonRuleError) return error.violation;
    throw error;
  }
};

const recordsWith = (...appointments: ReturnType<typeof anAppointment>[]): SalonRecords => ({
  ...emptyRecords,
  appointments,
});

describe('marcar horário', () => {
  it('guarda tempo e preço da hora da marcação e abre a ficha da cliente', () => {
    const { records, appointment } = bookAppointment(
      emptyRecords,
      catalog,
      aRequest({ serviceIds: ['cut', 'mask'] }),
      FROM_SITE,
      aStamp('novo'),
    );
    // Corte: 60 + 15 + 20, vira 105. Hidratação: 30 + 15 + 20, vira 75.
    expect(appointment).toMatchObject({
      startsAt: at(14),
      endsAt: at(17),
      priceInCents: 22000,
      status: 'confirmed',
      origin: 'site',
    });
    expect(records.clients).toEqual([
      expect.objectContaining({ name: 'Jaqueline Moura', phone: '88900000001' }),
    ]);
  });

  it('reaproveita a ficha e atualiza o cabelo de quem já veio', () => {
    const first = bookAppointment(emptyRecords, catalog, aRequest(), FROM_SITE, aStamp('um'));
    const second = bookAppointment(
      first.records,
      catalog,
      aRequest({
        contact: { name: ' jaqueline  MOURA ', phone: '88 90000-0001' },
        hair: { type: '3B', length: 'short' },
        slot: { date: '2026-12-31', startsAt: at(9), professionalId: 'bia' },
      }),
      FROM_SITE,
      aStamp('dois'),
    );
    expect(second.records.clients).toHaveLength(1);
    expect(second.records.clients[0]?.hair.length).toBe('short');
    expect(second.appointment.clientId).toBe(first.appointment.clientId);
  });

  it('recusa o segundo clique no mesmo horário', () => {
    const { records } = bookAppointment(emptyRecords, catalog, aRequest(), FROM_SITE, aStamp('um'));
    const second = () => bookAppointment(records, catalog, aRequest(), FROM_SITE, aStamp('dois'));
    expect(violationOf(second)).toBe('slot-taken');
  });

  it('recusa quem não faz o serviço, serviço fora do ar e contato incompleto', () => {
    const book = (request: Parameters<typeof aRequest>[0], salon = catalog) =>
      violationOf(() =>
        bookAppointment(emptyRecords, salon, aRequest(request), FROM_SITE, aStamp('x')),
      );
    const slot = { date: '2026-12-31', startsAt: at(14), professionalId: 'bia' } as const;

    expect(book({ slot, serviceIds: ['mask'] })).toBe('slot-taken');
    expect(book({}, aCatalog({ services: [aService({ isActive: false })] }))).toBe(
      'service-unavailable',
    );
    expect(book({ serviceIds: [] })).toBe('service-unavailable');
    expect(book({ contact: { name: 'Jaqueline', phone: '9000-0001' } })).toBe('contact-invalid');
  });

  it('deixa a recepção encostar um atendimento no outro, mas nunca cruzar', () => {
    const records = recordsWith(anAppointment({ startsAt: at(13), endsAt: at(14) }));
    const back = aRequest();
    const crossing = aRequest({ slot: { ...back.slot, startsAt: at(13, 45) } });

    expect(violationOf(() => bookAppointment(records, catalog, back, FROM_SITE, aStamp('x')))).toBe(
      'slot-taken',
    );
    expect(
      violationOf(() => bookAppointment(records, catalog, back, FROM_PANEL, aStamp('x'))),
    ).toBeNull();
    expect(
      violationOf(() => bookAppointment(records, catalog, crossing, FROM_PANEL, aStamp('x'))),
    ).toBe('slot-taken');
  });

  it('nunca deixa dois atendimentos cruzados, marque quem marcar, quantas vezes for', () => {
    let records = emptyRecords;
    let state = 7;
    // Sorteio com semente fixa: o teste tenta sempre as mesmas 600 marcações.
    const draw = (limit: number) => {
      state = (state * 48271) % 2147483647;
      return state % limit;
    };
    for (let attempt = 0; attempt < 600; attempt++) {
      const request = aRequest({
        contact: { name: `Cliente ${'abcdefghij'.charAt(draw(10))}`, phone: '88900000001' },
        hair: { type: HAIR_TYPES[draw(9)] ?? '2A', length: HAIR_LENGTHS[draw(4)] ?? 'short' },
        slot: {
          date: draw(2) ? '2026-12-31' : '2027-01-04',
          startsAt: at(9) + draw(37) * 15,
          professionalId: draw(2) ? 'ana' : 'bia',
        },
      });
      try {
        const terms = draw(2) ? FROM_SITE : FROM_PANEL;
        const stamp = aStamp(`n${attempt}`);
        ({ records } = bookAppointment(records, catalog, request, terms, stamp));
      } catch (error) {
        if (!(error instanceof SalonRuleError)) throw error;
      }
    }

    const held = records.appointments.filter(holdsTime);
    const crossings = held.flatMap((a, index) =>
      held
        .slice(index + 1)
        .filter(
          (b) => a.professionalId === b.professionalId && a.date === b.date && overlaps(a, b),
        ),
    );
    expect(held.length).toBeGreaterThan(10);
    expect(crossings).toEqual([]);
  });
});

describe('remarcar', () => {
  const move = (records: SalonRecords, startsAt: number, professionalId = 'ana') =>
    rescheduleAppointment(
      records,
      catalog,
      'a1',
      { date: '2026-12-31', startsAt, professionalId },
      POLICY,
      NOW,
    );

  it('aceita um horário que cruza com o antigo dela mesma', () => {
    const [moved] = move(recordsWith(anAppointment()), at(14, 30)).appointments;
    expect(moved).toMatchObject({ startsAt: at(14, 30), endsAt: at(16, 15) });
  });

  it('mantém o preço combinado e apaga o lembrete do horário antigo', () => {
    const before = anAppointment({ priceInCents: 7000, remindedAt: NOW });
    const [moved] = move(recordsWith(before), at(9)).appointments;
    expect(moved).toMatchObject({ priceInCents: 7000, remindedAt: null });
  });

  it('não entra no horário de outra cliente', () => {
    const other = anAppointment({ id: 'a2', startsAt: at(9), endsAt: at(10) });
    expect(violationOf(() => move(recordsWith(anAppointment(), other), at(9, 30)))).toBe(
      'slot-taken',
    );
  });

  it('não mexe no que já foi atendido', () => {
    expect(violationOf(() => move(recordsWith(anAppointment({ status: 'done' })), at(9)))).toBe(
      'appointment-closed',
    );
  });
});

describe('mudar a situação', () => {
  const missed = anAppointment({
    date: NOW.date,
    startsAt: at(9),
    endsAt: at(11),
    status: 'noShow',
  });

  it('recebe quem chegou depois da falta, se o horário ainda estiver livre', () => {
    const [back] = changeStatus(recordsWith(missed), 'a1', 'arrived', NOW).appointments;
    expect(back?.status).toBe('arrived');
  });

  it('não devolve o horário da falta se outra cliente já entrou nele', () => {
    const filler = anAppointment({ ...missed, id: 'a2', status: 'inService' });
    const records = recordsWith(missed, filler);
    expect(violationOf(() => changeStatus(records, 'a1', 'arrived', NOW))).toBe('slot-taken');
  });

  it('recusa passo que a situação não permite', () => {
    const done = recordsWith(anAppointment({ status: 'done' }));
    expect(violationOf(() => changeStatus(done, 'a1', 'confirmed', NOW))).toBe(
      'transition-not-allowed',
    );
  });
});

describe('a cliente mexendo pelo código', () => {
  const check = (changes: Parameters<typeof anAppointment>[0], code = 'K7M4XQ') =>
    violationOf(() =>
      assertClientCanChange(recordsWith(anAppointment(changes)), catalog, code, NOW),
    );

  it('diz por que não dá: código errado, prazo vencido ou horário encerrado', () => {
    expect(check({})).toBeNull();
    expect(check({}, 'ZZZZZZ')).toBe('code-not-found');
    expect(check({ date: NOW.date, startsAt: at(18) })).toBe('deadline-passed');
    expect(check({ status: 'cancelled' })).toBe('appointment-closed');
  });
});

describe('bloquear a agenda', () => {
  const block = {
    id: 'b1',
    professionalId: 'ana',
    date: '2026-12-31',
    startsAt: at(15),
    endsAt: at(16),
    reason: 'Curso',
  } as const;

  it('fecha o horário para marcação', () => {
    const records = addBlock(emptyRecords, block);
    const request = aRequest();
    expect(
      violationOf(() => bookAppointment(records, catalog, request, FROM_PANEL, aStamp('x'))),
    ).toBe('slot-taken');
  });

  it('não passa por cima de cliente marcada, mas usa o lugar de quem cancelou', () => {
    expect(violationOf(() => addBlock(recordsWith(anAppointment()), block))).toBe(
      'block-over-appointment',
    );
    const cancelled = recordsWith(anAppointment({ status: 'cancelled' }));
    expect(violationOf(() => addBlock(cancelled, block))).toBeNull();
  });
});

describe('quem saiu da equipe', () => {
  it('não recebe marcação nova', () => {
    const salon = aCatalog({ professionals: [aProfessional({ isActive: false })] });
    expect(
      violationOf(() => bookAppointment(emptyRecords, salon, aRequest(), FROM_SITE, aStamp('x'))),
    ).toBe('slot-taken');
  });
});
