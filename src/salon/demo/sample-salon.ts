// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { Appointment } from '../../domain/appointment';
import { shiftOn, type Catalog } from '../../domain/catalog';
import { closureOn } from '../../domain/holidays';
import type { SalonRecords, TimeBlock } from '../../domain/records';
import {
  addDays,
  daysBetween,
  eachDay,
  type LocalDate,
  type SalonMoment,
} from '../../domain/salon-time';
import { createDraw } from './draw';
import { SampleAgenda, type DayRhythm } from './sample-agenda';
import { createSampleClients } from './sample-clients';
import { cancelLongestOf, drawPastFates, missOneOf, remindSomeOf, settleUntil } from './sample-day';
import { createSampleWaitlist } from './sample-waitlist';

const DAYS_OF_HISTORY = 35;
const DAYS_AHEAD = 24;
const FIRST_SEED_DAY = '2020-01-01';
const SAMPLE_ID_PREFIX = 'exemplo-';

/** O que quem visita criou. Não pode sumir quando o exemplo do dia é refeito. */
export type VisitorRecords = Pick<SalonRecords, 'clients' | 'appointments' | 'waitlist'>;

const NOTHING_FROM_VISITOR: VisitorRecords = { clients: [], appointments: [], waitlist: [] };

export function isFromVisitor({ id }: { id: string }): boolean {
  return !id.startsWith(SAMPLE_ID_PREFIX);
}

/** Um salão com um mês de história, o dia em andamento e a agenda das próximas semanas. */
export function createSampleRecords(
  catalog: Catalog,
  now: SalonMoment,
  visitor: VisitorRecords = NOTHING_FROM_VISITOR,
): SalonRecords {
  const today = now.date;
  const draw = createDraw(daysBetween(FIRST_SEED_DAY, today));
  const nextDay = nextOpenDay(today, catalog);
  const base: SalonRecords = {
    clients: [...createSampleClients(draw), ...visitor.clients],
    appointments: visitor.appointments,
    blocks: [
      ...lastHourOf('dandara', today, 'Dentista', catalog),
      ...lastHourOf('luzia', nextDay, 'Curso de cor', catalog),
    ],
    waitlist: [],
  };

  const agenda = new SampleAgenda(base, catalog, draw);
  for (const date of eachDay(addDays(today, -DAYS_OF_HISTORY), addDays(today, DAYS_AHEAD))) {
    agenda.fillDay(date, rhythmAfter(daysBetween(today, date)));
  }

  let sample: readonly Appointment[] = agenda.appointments.filter((item) => !isFromVisitor(item));
  sample = settleUntil(drawPastFates(sample, now, draw), now);
  sample = missOneOf(sample, today);
  sample = cancelLongestOf(sample, today, now);
  sample = cancelLongestOf(sample, nextDay, now);
  sample = remindSomeOf(sample, nextDay, now);

  const records = { ...base, appointments: [...sample, ...settleUntil(visitor.appointments, now)] };
  return {
    ...records,
    waitlist: [...createSampleWaitlist(records, catalog, now, draw), ...visitor.waitlist],
  };
}

/** Cheio hoje, com algum espaço amanhã e folgado mais para a frente, como agenda de verdade. */
function rhythmAfter(daysFromToday: number): DayRhythm {
  if (daysFromToday <= 0) return { load: 0.84, gaps: [30, 45, 60] };
  if (daysFromToday === 1) return { load: 0.72, gaps: [45, 60, 90] };
  if (daysFromToday <= 4) return { load: 0.5, gaps: [60, 90, 120, 150] };
  if (daysFromToday <= 11) return { load: 0.32, gaps: [90, 120, 150] };
  return { load: 0.14, gaps: [90, 120, 180] };
}

function nextOpenDay(date: LocalDate, { closures }: Catalog): LocalDate {
  let next = addDays(date, 1);
  while (closureOn(next, closures)) next = addDays(next, 1);
  return next;
}

function lastHourOf(
  professionalId: string,
  date: LocalDate,
  reason: string,
  catalog: Catalog,
): TimeBlock[] {
  const professional = catalog.professionals.find(({ id }) => id === professionalId);
  const shift = professional ? shiftOn(professional, date) : null;
  if (!shift) return [];
  const { endsAt } = shift;
  const id = `${SAMPLE_ID_PREFIX}b-${professionalId}`;
  return [{ id, professionalId, date, startsAt: endsAt - 60, endsAt, reason }];
}
