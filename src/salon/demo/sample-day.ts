// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { byStart, minutesUntilStart, type Appointment } from '../../domain/appointment';
import { durationOf } from '../../domain/interval';
import { addMinutes, type LocalDate, type SalonMoment } from '../../domain/salon-time';
import type { Draw } from './draw';

const NO_SHOW_PROBABILITY = 0.045;
const CANCELLED_PROBABILITY = 0.05;
const MINUTES_ARRIVING_EARLY = 10;
const MINUTES_TO_FILL_AN_OPENING = 100;
const SHORTEST_OPENING_MINUTES = 75;
const UPCOMING_TO_KEEP_THE_DAY_FULL = 4;
const SHARE_ALREADY_REMINDED = 0.35;
const DONE_BEFORE_A_NO_SHOW = 3;

type Agenda = readonly Appointment[];

/** Dá aos dias passados as faltas e os cancelamentos que todo salão tem. */
export function drawPastFates(appointments: Agenda, now: SalonMoment, draw: Draw): Agenda {
  return appointments.map((item) => {
    if (item.date >= now.date) return item;
    if (draw.chance(NO_SHOW_PROBABILITY)) return { ...item, status: 'noShow' };
    if (draw.chance(CANCELLED_PROBABILITY)) return { ...item, status: 'cancelled' };
    return item;
  });
}

/** Anda com o dia até agora: quem terminou saiu, quem começou está na cadeira, a próxima chegou. */
export function settleUntil(appointments: Agenda, now: SalonMoment): Agenda {
  return appointments.map((item) => {
    if (!['confirmed', 'arrived', 'inService'].includes(item.status)) return item;
    if (minutesUntilStart({ date: item.date, startsAt: item.endsAt }, now) <= 0) {
      return { ...item, status: 'done' };
    }
    const untilStart = minutesUntilStart(item, now);
    if (untilStart <= 0) return { ...item, status: 'inService' };
    if (untilStart <= MINUTES_ARRIVING_EARLY) return { ...item, status: 'arrived' };
    return item;
  });
}

/** Marca como falta o último atendimento encerrado do dia, quando já houve movimento bastante. */
export function missOneOf(appointments: Agenda, date: LocalDate): Agenda {
  const done = appointments
    .filter((item) => item.date === date && item.status === 'done')
    .toSorted(byStart);
  const missed = done.length > DONE_BEFORE_A_NO_SHOW ? done.slice(-1) : [];
  return change(appointments, missed, { status: 'noShow' });
}

/** Cancela o atendimento mais longo que ainda dá tempo de preencher, se o dia continuar cheio. */
export function cancelLongestOf(appointments: Agenda, date: LocalDate, now: SalonMoment): Agenda {
  const upcoming = appointments.filter(
    (item) =>
      item.date === date && item.status === 'confirmed' && minutesUntilStart(item, now) >= 0,
  );
  if (upcoming.length < UPCOMING_TO_KEEP_THE_DAY_FULL) return appointments;

  const [longest] = upcoming
    .filter(
      (item) =>
        durationOf(item) >= SHORTEST_OPENING_MINUTES &&
        minutesUntilStart(item, now) >= MINUTES_TO_FILL_AN_OPENING,
    )
    .toSorted((a, b) => durationOf(b) - durationOf(a) || byStart(a, b));
  return change(appointments, longest ? [longest] : [], { status: 'cancelled' });
}

/** Deixa os primeiros lembretes de amanhã já mandados e o resto por fazer. */
export function remindSomeOf(appointments: Agenda, date: LocalDate, now: SalonMoment): Agenda {
  const confirmed = appointments
    .filter((item) => item.date === date && item.status === 'confirmed')
    .toSorted(byStart);
  const alreadyReminded = confirmed.slice(0, Math.floor(confirmed.length * SHARE_ALREADY_REMINDED));
  return change(appointments, alreadyReminded, { remindedAt: addMinutes(now, -25) });
}

function change(appointments: Agenda, chosen: Agenda, changes: Partial<Appointment>): Agenda {
  return appointments.map((item) => (chosen.includes(item) ? { ...item, ...changes } : item));
}
