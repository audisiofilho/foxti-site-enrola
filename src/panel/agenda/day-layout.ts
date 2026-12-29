// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { byStart, holdsTime, type Appointment } from '../../domain/appointment';
import { freeIntervals } from '../../domain/availability';
import { shiftOn, type Catalog, type Professional, type WorkShift } from '../../domain/catalog';
import { closureOn } from '../../domain/holidays';
import { durationOf, overlaps, type Interval } from '../../domain/interval';
import { SLOT_MINUTES, roundUpToSlot } from '../../domain/quote';
import { busyPeriods, type SalonRecords, type TimeBlock } from '../../domain/records';
import type { LocalDate, SalonMoment } from '../../domain/salon-time';

/** O que aparece na coluna de uma pessoa, de cima para baixo. */
export interface AgendaColumn {
  professional: Professional;
  /** Null na folga. */
  shift: WorkShift | null;
  appointments: readonly Appointment[];
  /** Faltas do dia, enquanto ninguém ocupou o lugar delas. */
  missed: readonly Appointment[];
  blocks: readonly TimeBlock[];
  free: readonly Interval[];
}

export interface DayLayout {
  /** Primeira e última hora da grade, em hora cheia. */
  hours: Interval;
  columns: readonly AgendaColumn[];
}

const MINUTES_PER_HOUR = 60;

/** Monta a grade do dia, ou null quando o salão não abre. */
export function layoutDay(
  date: LocalDate,
  catalog: Catalog,
  records: SalonRecords,
  now: SalonMoment,
): DayLayout | null {
  if (closureOn(date, catalog.closures)) return null;

  const onDate = <Dated extends { date: LocalDate }>(items: readonly Dated[]) =>
    items.filter((item) => item.date === date);
  const appointments = onDate(records.appointments).toSorted(byStart);
  const blocks = onDate(records.blocks);
  const occupancy = { busy: busyPeriods({ appointments, blocks }), closures: catalog.closures };

  const columns = catalog.professionals
    .filter(({ id, isActive }) => isActive || appointments.some((a) => a.professionalId === id))
    .map((professional): AgendaColumn => {
      const own = appointments.filter((item) => item.professionalId === professional.id);
      const held = own.filter(holdsTime);
      return {
        professional,
        shift: shiftOn(professional, date),
        appointments: held,
        missed: own.filter(
          (item) => item.status === 'noShow' && !held.some((other) => overlaps(other, item)),
        ),
        blocks: blocks.filter((item) => item.professionalId === professional.id),
        free: freeIntervals(professional, date, occupancy, 0).flatMap((interval) =>
          stillAhead(interval, date, now),
        ),
      };
    });
  return { hours: hoursOf(columns), columns };
}

/** Só o pedaço que ainda dá para usar, a partir do próximo quarto de hora. */
function stillAhead(interval: Interval, date: LocalDate, now: SalonMoment): Interval[] {
  if (date < now.date) return [];
  const startsAt =
    date === now.date
      ? Math.max(interval.startsAt, roundUpToSlot(now.minute))
      : roundUpToSlot(interval.startsAt);
  const rest = { startsAt, endsAt: interval.endsAt };
  return durationOf(rest) >= SLOT_MINUTES ? [rest] : [];
}

function hoursOf(columns: readonly AgendaColumn[]): Interval {
  const intervals = columns.flatMap(({ shift, appointments }) => [
    ...(shift ? [shift] : []),
    ...appointments,
  ]);
  const first = Math.min(...intervals.map(({ startsAt }) => startsAt));
  const last = Math.max(...intervals.map(({ endsAt }) => endsAt));
  return {
    startsAt: Math.floor(first / MINUTES_PER_HOUR) * MINUTES_PER_HOUR,
    endsAt: Math.ceil(last / MINUTES_PER_HOUR) * MINUTES_PER_HOUR,
  };
}
