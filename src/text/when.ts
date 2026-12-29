// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { Interval } from '../domain/interval';
import { WEEKDAYS, weekdayOf, type LocalDate, type MinuteOfDay } from '../domain/salon-time';

const WEEKDAY_NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const WEEKDAY_SHORT_NAMES = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MONTH_NAMES = [
  ...['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho'],
  ...['julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
];

/** 870 vira "14h30". 540 vira "9h". */
export function formatTime(minute: MinuteOfDay): string {
  const minutes = minute % 60;
  return `${Math.floor(minute / 60)}h${minutes === 0 ? '' : String(minutes).padStart(2, '0')}`;
}

/** 105 vira "1h45". 45 vira "45 min". */
export function formatDuration(minutes: number): string {
  return minutes < 60 ? `${minutes} min` : formatTime(minutes);
}

/** "das 9h às 18h" */
export function formatSpan({ startsAt, endsAt }: Interval): string {
  return `das ${formatTime(startsAt)} às ${formatTime(endsAt)}`;
}

/** "quinta, 31 de dezembro" */
export function formatDay(date: LocalDate): string {
  const { day, month } = partsOf(date);
  return `${weekdayName(date)}, ${day === 1 ? '1º' : day} de ${MONTH_NAMES[month - 1] ?? ''}`;
}

/** "qui, 31/12" */
export function formatShortDay(date: LocalDate): string {
  return `${shortWeekdayName(date)}, ${formatDayAndMonth(date)}`;
}

/** "31/12" */
export function formatDayAndMonth(date: LocalDate): string {
  return `${date.slice(8)}/${date.slice(5, 7)}`;
}

export function weekdayName(date: LocalDate): string {
  return WEEKDAY_NAMES[WEEKDAYS.indexOf(weekdayOf(date))] ?? '';
}

export function shortWeekdayName(date: LocalDate): string {
  return WEEKDAY_SHORT_NAMES[WEEKDAYS.indexOf(weekdayOf(date))] ?? '';
}

export function monthName(date: LocalDate): string {
  return MONTH_NAMES[partsOf(date).month - 1] ?? '';
}

export function dayOfMonth(date: LocalDate): number {
  return partsOf(date).day;
}

function partsOf(date: LocalDate): { day: number; month: number } {
  return { day: Number(date.slice(8)), month: Number(date.slice(5, 7)) };
}
