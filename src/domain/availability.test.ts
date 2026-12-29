// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { describe, expect, it } from 'vitest';
import {
  dayStatus,
  findFirstSlot,
  findSlots,
  freeIntervals,
  isSlotFree,
  mainSlots,
  withoutOwn,
  type BusyPeriod,
  type SlotSearch,
} from './availability';
import { EVERY_DAY, POLICY, aProfessional, at } from './catalog.fixture';

const WEDNESDAY = '2026-12-30';
const THURSDAY = '2026-12-31';
const NEW_YEAR = '2027-01-01';
const SUNDAY = '2027-01-03';
const ana = aProfessional();
const bia = aProfessional({ id: 'bia', name: 'Bia' });

const busyWith = (
  startsAt: number,
  endsAt: number,
  changes: Partial<BusyPeriod> = {},
): BusyPeriod => ({
  professionalId: 'ana',
  date: THURSDAY,
  startsAt,
  endsAt,
  kind: 'appointment',
  ...changes,
});

const search = (changes: Partial<SlotSearch> = {}): SlotSearch => ({
  professionals: [ana],
  busy: [],
  closures: [],
  rules: POLICY,
  durationMinutes: 60,
  now: { date: WEDNESDAY, minute: at(10) },
  ...changes,
});

const startsOn = (date: Parameters<typeof findSlots>[0], changes: Partial<SlotSearch> = {}) =>
  findSlots(date, search(changes)).map((slot) => slot.startsAt);

describe('faixas livres', () => {
  it('tira o almoço da jornada', () => {
    expect(freeIntervals(ana, THURSDAY, { busy: [], closures: [] }, 15)).toEqual([
      { startsAt: at(9), endsAt: at(12) },
      { startsAt: at(13), endsAt: at(18) },
    ]);
  });

  it('não existe na folga, no domingo nem no feriado', () => {
    const offOnThursday = aProfessional({ week: { ...EVERY_DAY, thursday: null } });
    expect(freeIntervals(offOnThursday, THURSDAY, { busy: [], closures: [] }, 0)).toEqual([]);
    expect(freeIntervals(ana, SUNDAY, { busy: [], closures: [] }, 0)).toEqual([]);
    expect(freeIntervals(ana, NEW_YEAR, { busy: [], closures: [] }, 0)).toEqual([]);
  });
});

describe('horários oferecidos', () => {
  it('anda de 15 em 15 minutos e só oferece começo em que o atendimento inteiro cabe', () => {
    const starts = startsOn(THURSDAY, { durationMinutes: 150 });
    expect(starts.filter((start) => start < at(12))).toEqual([at(9), at(9, 15), at(9, 30)]);
    expect(starts.at(-1)).toBe(at(15, 30));
  });

  it('não oferece horário que invade o almoço', () => {
    const starts = startsOn(THURSDAY);
    expect(starts).toContain(at(11));
    expect(starts).not.toContain(at(11, 15));
    expect(starts).not.toContain(at(12));
    expect(starts).toContain(at(13));
  });

  it('guarda o respiro antes e depois de outro atendimento', () => {
    const starts = startsOn(THURSDAY, { busy: [busyWith(at(14), at(15))] });
    expect(starts.filter((start) => start >= at(12))).toEqual([
      ...[at(15, 15), at(15, 30), at(15, 45), at(16)],
      ...[at(16, 15), at(16, 30), at(16, 45), at(17)],
    ]);
  });

  it('encosta em bloqueio, que não precisa de respiro', () => {
    const block = busyWith(at(14), at(15), { kind: 'block' });
    const starts = startsOn(THURSDAY, { busy: [block] });
    expect(starts).toContain(at(13));
    expect(starts).toContain(at(15));
  });

  it('volta para a grade quando a agenda termina em minuto quebrado', () => {
    const starts = startsOn(THURSDAY, { busy: [busyWith(at(9), at(9, 50))] });
    expect(starts[0]).toBe(at(10, 15));
  });

  it('respeita a antecedência mínima no próprio dia', () => {
    expect(startsOn(WEDNESDAY)[0]).toBe(at(13));
    const early = { now: { date: WEDNESDAY, minute: at(7, 10) } } as const;
    expect(startsOn(WEDNESDAY, early)[0]).toBe(at(9, 15));
  });

  it('atravessa a meia-noite quando a antecedência passa do dia', () => {
    const lateNight = { now: { date: WEDNESDAY, minute: at(23) } } as const;
    expect(
      startsOn(THURSDAY, { ...lateNight, rules: { ...POLICY, minNoticeMinutes: 11 * 60 } })[0],
    ).toBe(at(10));
  });

  it('não oferece dia que já passou nem além do limite da agenda', () => {
    const untilTomorrow = {
      now: { date: '2026-12-29', minute: at(10) },
      rules: { ...POLICY, maxDaysAhead: 1 },
    } as const;
    expect(startsOn('2026-12-28', untilTomorrow)).toEqual([]);
    expect(startsOn(WEDNESDAY, untilTomorrow)).not.toEqual([]);
    expect(startsOn(THURSDAY, untilTomorrow)).toEqual([]);
  });

  it('não oferece nada quando o atendimento é maior que qualquer faixa do dia', () => {
    expect(startsOn(THURSDAY, { durationMinutes: 6 * 60 })).toEqual([]);
    expect(dayStatus(THURSDAY, search({ durationMinutes: 6 * 60 }))).toBe('full');
  });
});

describe('quem estiver livre primeiro', () => {
  it('junta os horários de quem pode atender, sem repetir', () => {
    const busy = [busyWith(at(9), at(12))];
    const slots = findSlots(THURSDAY, search({ professionals: [ana, bia], busy }));
    const starts = slots.map((slot) => slot.startsAt);

    expect(new Set(starts).size).toBe(starts.length);
    expect(slots.find((slot) => slot.startsAt === at(9))?.professionalId).toBe('bia');
  });

  it('dá o horário a quem está com o dia mais folgado', () => {
    const busy = [busyWith(at(13), at(14), { professionalId: 'ana' })];
    const slots = findSlots(THURSDAY, search({ professionals: [ana, bia], busy }));
    expect(slots.find((slot) => slot.startsAt === at(16))?.professionalId).toBe('bia');
  });

  it('acha o primeiro horário pulando dia cheio, feriado e domingo', () => {
    const fullDays = [WEDNESDAY, THURSDAY, '2027-01-02'] as const;
    const busy = fullDays.map((date) => busyWith(at(9), at(18), { date }));
    expect(findFirstSlot(search({ busy }))).toEqual({
      date: '2027-01-04',
      startsAt: at(9),
      professionalId: 'ana',
    });
  });

  it('avisa que não há horário quando a agenda inteira está cheia', () => {
    expect(findFirstSlot(search({ professionals: [] }))).toBeNull();
  });
});

describe('lista enxuta para o celular', () => {
  it('mostra hora cheia, meia hora e o primeiro começo de cada brecha', () => {
    const busy = [busyWith(at(9), at(10)), busyWith(at(13), at(14))];
    const slots = findSlots(THURSDAY, search({ busy }));
    expect(mainSlots(slots).map(({ startsAt }) => startsAt)).toEqual([
      ...[at(10, 15), at(10, 30), at(11)],
      ...[at(14, 15), at(14, 30), at(15), at(15, 30), at(16), at(16, 30), at(17)],
    ]);
  });
});

describe('quem está remarcando', () => {
  it('não é atrapalhada pelo próprio horário', () => {
    const own = busyWith(at(14), at(15));
    const other = busyWith(at(16), at(17));
    expect(withoutOwn([own, other], own)).toEqual([other]);
  });
});

describe('situação do dia', () => {
  it('diferencia fechado, folga, cheio e aberto', () => {
    const offOnThursday = aProfessional({ week: { ...EVERY_DAY, thursday: null } });
    expect(dayStatus(NEW_YEAR, search())).toBe('closed');
    expect(dayStatus(THURSDAY, search({ professionals: [offOnThursday] }))).toBe('dayOff');
    expect(dayStatus(THURSDAY, search({ busy: [busyWith(at(9), at(18))] }))).toBe('full');
    expect(dayStatus(THURSDAY, search())).toBe('open');
  });

  it('confere se um horário escolhido continua livre', () => {
    const slot = { date: THURSDAY, startsAt: at(14), professionalId: 'ana' } as const;
    expect(isSlotFree(slot, search())).toBe(true);
    expect(isSlotFree(slot, search({ busy: [busyWith(at(14, 30), at(15))] }))).toBe(false);
    expect(isSlotFree({ ...slot, startsAt: at(14, 5) }, search())).toBe(false);
  });
});
