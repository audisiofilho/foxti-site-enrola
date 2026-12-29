// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { shiftOn, type Closure, type Professional, type SalonPolicy } from './catalog';
import { closureOn } from './holidays';
import { contains, durationOf, subtract, widen, type Interval } from './interval';
import { SLOT_MINUTES, roundUpToSlot } from './quote';
import {
  addDays,
  addMinutes,
  daysBetween,
  eachDay,
  minutesBetween,
  type LocalDate,
  type MinuteOfDay,
  type SalonMoment,
} from './salon-time';

/** Pedaço ocupado da agenda, sem dizer de quem é. É tudo que o site público fica sabendo. */
export interface BusyPeriod extends Interval {
  professionalId: string;
  date: LocalDate;
  /** Entre atendimentos existe respiro; ao lado de um bloqueio, não. */
  kind: 'appointment' | 'block';
}

/** Um começo de atendimento que a agenda aceita. */
export interface Slot {
  date: LocalDate;
  startsAt: MinuteOfDay;
  professionalId: string;
}

export type SlotRules = Pick<SalonPolicy, 'bufferMinutes' | 'minNoticeMinutes' | 'maxDaysAhead'>;

/** O que já ocupa a agenda e os dias em que o salão fecha. */
export interface Occupancy {
  busy: readonly BusyPeriod[];
  closures: readonly Closure[];
}

export interface SlotSearch extends Occupancy {
  /** Quem pode atender. Uma pessoa só, ou várias para "quem estiver livre primeiro". */
  professionals: readonly Professional[];
  rules: SlotRules;
  durationMinutes: number;
  now: SalonMoment;
}

export type DayStatus = 'closed' | 'dayOff' | 'full' | 'open';

/** Faixas em que a pessoa pode atender: jornada menos almoço, bloqueios e atendimentos. */
export function freeIntervals(
  professional: Professional,
  date: LocalDate,
  { busy, closures }: Occupancy,
  bufferMinutes: number,
): Interval[] {
  const shift = shiftOn(professional, date);
  if (!shift || closureOn(date, closures)) return [];

  const holes: Interval[] = busy
    .filter((period) => period.professionalId === professional.id && period.date === date)
    .map((period) => (period.kind === 'appointment' ? widen(period, bufferMinutes) : period));
  if (shift.lunch) holes.push(shift.lunch);

  return holes.reduce<Interval[]>(subtract, [{ startsAt: shift.startsAt, endsAt: shift.endsAt }]);
}

/** Começos possíveis no dia, um por horário, já com quem atende. */
export function findSlots(date: LocalDate, search: SlotSearch): Slot[] {
  if (daysBetween(search.now.date, date) > search.rules.maxDaysAhead) return [];

  const byWorkload = search.professionals.toSorted(
    (a, b) => bookedMinutes(a.id, date, search.busy) - bookedMinutes(b.id, date, search.busy),
  );
  const slotByStart = new Map<MinuteOfDay, Slot>();
  for (const professional of byWorkload) {
    for (const startsAt of startsThatFit(professional, date, search)) {
      if (!slotByStart.has(startsAt)) {
        slotByStart.set(startsAt, { date, startsAt, professionalId: professional.id });
      }
    }
  }
  return [...slotByStart.values()].toSorted((a, b) => a.startsAt - b.startsAt);
}

/** O primeiro horário em que o atendimento inteiro cabe, de hoje até o limite da agenda. */
export function findFirstSlot(search: SlotSearch): Slot | null {
  const { now, rules } = search;
  for (const date of eachDay(now.date, addDays(now.date, rules.maxDaysAhead))) {
    const [first] = findSlots(date, search);
    if (first) return first;
  }
  return null;
}

/**
 * Enxuga a lista para caber no celular: as horas cheias e meias, mais o primeiro começo de cada
 * brecha, que é o que não deixa buraco na agenda.
 */
export function mainSlots(slots: readonly Slot[]): Slot[] {
  return slots.filter(({ startsAt }, index) => {
    const previous = slots[index - 1];
    const opensGap = !previous || startsAt - previous.startsAt > SLOT_MINUTES;
    return opensGap || startsAt % 30 === 0;
  });
}

/** Tira da conta o próprio atendimento de quem está remarcando. */
export function withoutOwn(
  busy: readonly BusyPeriod[],
  own: Omit<BusyPeriod, 'kind'>,
): BusyPeriod[] {
  return busy.filter(
    ({ professionalId, date, startsAt, endsAt }) =>
      professionalId !== own.professionalId ||
      date !== own.date ||
      startsAt !== own.startsAt ||
      endsAt !== own.endsAt,
  );
}

export function isSlotFree(slot: Slot, search: SlotSearch): boolean {
  const professionals = search.professionals.filter(({ id }) => id === slot.professionalId);
  return findSlots(slot.date, { ...search, professionals }).some(
    ({ startsAt }) => startsAt === slot.startsAt,
  );
}

export function dayStatus(date: LocalDate, search: SlotSearch): DayStatus {
  if (closureOn(date, search.closures)) return 'closed';
  if (search.professionals.every((professional) => !shiftOn(professional, date))) return 'dayOff';
  return findSlots(date, search).length > 0 ? 'open' : 'full';
}

function startsThatFit(
  professional: Professional,
  date: LocalDate,
  search: SlotSearch,
): MinuteOfDay[] {
  const { rules, now, durationMinutes } = search;
  const earliest = addMinutes(now, rules.minNoticeMinutes);

  return freeIntervals(professional, date, search, rules.bufferMinutes).flatMap((free) => {
    const starts: MinuteOfDay[] = [];
    for (
      let startsAt = roundUpToSlot(free.startsAt);
      contains(free, { startsAt, endsAt: startsAt + durationMinutes });
      startsAt += SLOT_MINUTES
    ) {
      if (minutesBetween(earliest, { date, minute: startsAt }) >= 0) starts.push(startsAt);
    }
    return starts;
  });
}

function bookedMinutes(
  professionalId: string,
  date: LocalDate,
  busy: readonly BusyPeriod[],
): number {
  return busy
    .filter(
      (period) =>
        period.kind === 'appointment' &&
        period.professionalId === professionalId &&
        period.date === date,
    )
    .reduce((total, period) => total + durationOf(period), 0);
}
