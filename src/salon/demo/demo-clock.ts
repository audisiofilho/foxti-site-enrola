// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { Closure } from '../../domain/catalog';
import { closureOn } from '../../domain/holidays';
import { addDays, weekdayOf, type LocalDate, type SalonMoment } from '../../domain/salon-time';

interface Rhythm {
  /** Faixa em que a agenda tem passado, presente e futuro para mostrar. */
  livelyFrom: number;
  livelyUntil: number;
  /** Hora em que quase toda a equipe está atendendo. */
  busiest: number;
}

const WEEKDAY: Rhythm = {
  livelyFrom: 11 * 60 + 30,
  livelyUntil: 17 * 60,
  busiest: 14 * 60 + 20,
};
const SATURDAY: Rhythm = {
  livelyFrom: 9 * 60 + 45,
  livelyUntil: 12 * 60 + 30,
  busiest: 10 * 60 + 40,
};

const rhythmOf = (date: LocalDate) => (weekdayOf(date) === 'saturday' ? SATURDAY : WEEKDAY);

/**
 * Em que momento a demonstração abre. Com o salão em movimento, é agora mesmo. De noite, no domingo
 * ou no feriado, é a hora mais cheia do próximo dia de trabalho: o painel nunca abre parado.
 */
export function openingMoment(realNow: SalonMoment, closures: readonly Closure[]): SalonMoment {
  const isOpenDay = closureOn(realNow.date, closures) === null;
  const { livelyFrom, livelyUntil } = rhythmOf(realNow.date);
  if (isOpenDay && realNow.minute >= livelyFrom && realNow.minute < livelyUntil) return realNow;

  let date = isOpenDay && realNow.minute < livelyFrom ? realNow.date : addDays(realNow.date, 1);
  while (closureOn(date, closures)) date = addDays(date, 1);
  return { date, minute: rhythmOf(date).busiest };
}
