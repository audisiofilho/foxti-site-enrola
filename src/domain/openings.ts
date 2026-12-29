// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { byStart, holdsTime, minutesUntilStart, type Appointment } from './appointment';
import { freeIntervals, type Occupancy, type Slot } from './availability';
import { findProfessional, findServices, type Catalog } from './catalog';
import { contains, overlaps, type Interval } from './interval';
import { SLOT_MINUTES, quoteServices, roundUpToSlot, type Quote } from './quote';
import {
  addMinutes,
  minutesBetween,
  type LocalDate,
  type MinuteOfDay,
  type SalonMoment,
} from './salon-time';
import { periodOf, type WaitlistEntry } from './waitlist';

/** Quem é chamada para um encaixe precisa de tempo para ler, responder e chegar. */
const ARRIVAL_NOTICE_MINUTES = 60;

/** Espaço que vagou na agenda de alguém e ainda está livre. */
export interface Opening extends Interval {
  date: LocalDate;
  professionalId: string;
  /** Os atendimentos que saíram e abriram o espaço. */
  releasedBy: readonly Appointment[];
}

/** Uma pessoa da lista que cabe no espaço, com o horário sugerido e a conta pronta. */
export interface WaitlistMatch {
  entry: WaitlistEntry;
  slot: Slot;
  quote: Quote;
}

/** Espaços que cancelamentos e faltas abriram e ninguém ocupou, do mais próximo ao mais distante. */
export function findOpenings(
  appointments: readonly Appointment[],
  catalog: Catalog,
  occupancy: Occupancy,
  now: SalonMoment,
): Opening[] {
  const openings = new Map<string, Opening>();
  for (const released of appointments.filter((item) => !holdsTime(item)).toSorted(byStart)) {
    for (const free of freeAround(released, catalog, occupancy, now)) {
      const key = [released.professionalId, released.date, free.startsAt].join('/');
      openings.set(key, {
        ...free,
        date: released.date,
        professionalId: released.professionalId,
        releasedBy: [...(openings.get(key)?.releasedBy ?? []), released],
      });
    }
  }
  return [...openings.values()].toSorted(byStart);
}

/** Faixas livres em volta de um atendimento que saiu, enquanto ainda dá tempo de alguém chegar. */
function freeAround(
  released: Appointment,
  catalog: Catalog,
  occupancy: Occupancy,
  now: SalonMoment,
): Interval[] {
  const { date } = released;
  const professional = findProfessional(catalog, released.professionalId);
  return freeIntervals(professional, date, occupancy, catalog.policy.bufferMinutes).filter(
    (free) =>
      overlaps(free, released) &&
      minutesUntilStart({ date, startsAt: free.endsAt }, now) > ARRIVAL_NOTICE_MINUTES,
  );
}

/** Quem da lista cabe no espaço, em ordem de chegada. */
export function matchOpening(
  opening: Opening,
  waitlist: readonly WaitlistEntry[],
  catalog: Catalog,
  now: SalonMoment,
): WaitlistMatch[] {
  return waitlist
    .toSorted((a, b) => minutesBetween(b.createdAt, a.createdAt))
    .flatMap((entry) => {
      const quote = quoteServices(findServices(catalog, entry.serviceIds), entry.hair);
      const startsAt = findStart(opening, entry, quote.minutes, catalog, now);
      if (startsAt === undefined) return [];
      const slot = { date: opening.date, startsAt, professionalId: opening.professionalId };
      return [{ entry, slot, quote }];
    });
}

function findStart(
  opening: Opening,
  entry: WaitlistEntry,
  durationMinutes: number,
  catalog: Catalog,
  now: SalonMoment,
): MinuteOfDay | undefined {
  const professional = findProfessional(catalog, opening.professionalId);
  const suits =
    entry.dates.includes(opening.date) &&
    (entry.professionalId === null || entry.professionalId === professional.id) &&
    entry.serviceIds.every((id) => professional.serviceIds.includes(id));
  if (!suits) return undefined;

  const earliest = addMinutes(now, ARRIVAL_NOTICE_MINUTES);
  for (
    let startsAt = roundUpToSlot(opening.startsAt);
    contains(opening, { startsAt, endsAt: startsAt + durationMinutes });
    startsAt += SLOT_MINUTES
  ) {
    const hasTimeToArrive = minutesBetween(earliest, { date: opening.date, minute: startsAt }) >= 0;
    if (hasTimeToArrive && entry.periods.includes(periodOf(startsAt))) return startsAt;
  }
  return undefined;
}
