// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { Closure } from './catalog';
import { addDays, weekdayOf, type LocalDate } from './salon-time';

/** Feriados de data fixa. Fontes em docs/regras-da-agenda.md. */
const FIXED_HOLIDAYS: Readonly<Record<string, string>> = {
  '01-01': 'Ano-Novo',
  '03-25': 'Data Magna do Ceará',
  '04-21': 'Tiradentes',
  '05-01': 'Dia do Trabalho',
  '09-07': 'Independência',
  '10-12': 'Nossa Senhora Aparecida',
  '11-02': 'Finados',
  '11-15': 'Proclamação da República',
  '11-20': 'Consciência Negra',
  '12-25': 'Natal',
};

const DAYS_FROM_GOOD_FRIDAY_TO_EASTER = 2;

/** Domingo de Páscoa pelo método de Meeus, Jones e Butcher. */
export function easterOf(year: number): LocalDate {
  const goldenNumber = year % 19;
  const century = Math.floor(year / 100);
  const yearOfCentury = year % 100;
  const leapCorrection = century - Math.floor(century / 4);
  const moonCorrection = Math.floor((century - Math.floor((century + 8) / 25) + 1) / 3);
  const epact = (19 * goldenNumber + leapCorrection - moonCorrection + 15) % 30;
  const daysToSunday =
    (32 + 2 * (century % 4) + 2 * Math.floor(yearOfCentury / 4) - epact - (yearOfCentury % 4)) % 7;
  const lateMoon = Math.floor((goldenNumber + 11 * epact + 22 * daysToSunday) / 451);
  const daysAfterMarch22 = epact + daysToSunday - 7 * lateMoon;
  return addDays(`${year}-03-22`, daysAfterMarch22);
}

export function holidayOn(date: LocalDate): Closure | null {
  const goodFriday = addDays(easterOf(Number(date.slice(0, 4))), -DAYS_FROM_GOOD_FRIDAY_TO_EASTER);
  if (date === goodFriday) return { date, reason: 'Sexta-feira Santa' };
  const reason = FIXED_HOLIDAYS[date.slice(5)];
  return reason ? { date, reason } : null;
}

/** Por que o salão não abre naquele dia, ou null quando abre. */
export function closureOn(date: LocalDate, ownClosures: readonly Closure[]): Closure | null {
  if (weekdayOf(date) === 'sunday') return { date, reason: 'Domingo' };
  return holidayOn(date) ?? ownClosures.find((closure) => closure.date === date) ?? null;
}

/** O próximo dia em que o salão abre, sem contar o próprio dia. */
export function nextOpenDay(date: LocalDate, ownClosures: readonly Closure[]): LocalDate {
  let next = addDays(date, 1);
  while (closureOn(next, ownClosures)) next = addDays(next, 1);
  return next;
}

export function previousOpenDay(date: LocalDate, ownClosures: readonly Closure[]): LocalDate {
  let previous = addDays(date, -1);
  while (closureOn(previous, ownClosures)) previous = addDays(previous, -1);
  return previous;
}
