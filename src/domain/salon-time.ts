// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

/** Dia no calendário do salão, sem hora nem fuso: AAAA-MM-DD. */
export type LocalDate = `${number}-${number}-${number}`;

/** Minutos desde a meia-noite no relógio do salão. 14h30 é 870. */
export type MinuteOfDay = number;

/** Um instante lido no relógio de parede do salão. */
export interface SalonMoment {
  date: LocalDate;
  minute: MinuteOfDay;
}

/** Um período de dias, com as duas pontas incluídas. */
export interface DateRange {
  from: LocalDate;
  to: LocalDate;
}

export const WEEKDAYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const SALON_TIME_ZONE = 'America/Fortaleza';

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = MINUTES_PER_DAY * MS_PER_MINUTE;

const salonClock = new Intl.DateTimeFormat('en-CA', {
  timeZone: SALON_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

/** Que dia e que horas são no salão, seja qual for o fuso de quem pergunta. */
export function momentAt(instant: Date): SalonMoment {
  const parts = new Map(salonClock.formatToParts(instant).map(({ type, value }) => [type, value]));
  const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.get(type));
  return {
    date: toLocalDate(Date.UTC(read('year'), read('month') - 1, read('day'))),
    minute: read('hour') * MINUTES_PER_HOUR + read('minute'),
  };
}

/** O caminho de volta: o instante exato em que o relógio do salão marca aquele momento. */
export function instantOf(moment: SalonMoment): Date {
  const asIfUtc = toEpochMs(moment);
  const zoneShift = asIfUtc - toEpochMs(momentAt(new Date(asIfUtc)));
  return new Date(asIfUtc + zoneShift);
}

export function addDays(date: LocalDate, days: number): LocalDate {
  return toLocalDate(midnightUtc(date) + days * MS_PER_DAY);
}

export function daysBetween(from: LocalDate, to: LocalDate): number {
  return (midnightUtc(to) - midnightUtc(from)) / MS_PER_DAY;
}

/** Minutos de um momento até outro. Negativo quando o segundo já passou. */
export function minutesBetween(from: SalonMoment, to: SalonMoment): number {
  return daysBetween(from.date, to.date) * MINUTES_PER_DAY + (to.minute - from.minute);
}

export function addMinutes(moment: SalonMoment, minutes: number): SalonMoment {
  const total = moment.minute + minutes;
  const days = Math.floor(total / MINUTES_PER_DAY);
  return { date: addDays(moment.date, days), minute: total - days * MINUTES_PER_DAY };
}

export function weekdayOf(date: LocalDate): Weekday {
  const weekday = WEEKDAYS[new Date(midnightUtc(date)).getUTCDay()];
  if (!weekday) throw new RangeError(`Data inválida: ${date}`);
  return weekday;
}

/** Segunda-feira da semana em que o dia cai. */
export function mondayOf(date: LocalDate): LocalDate {
  const daysSinceMonday =
    (WEEKDAYS.indexOf(weekdayOf(date)) + WEEKDAYS.length - 1) % WEEKDAYS.length;
  return addDays(date, -daysSinceMonday);
}

export function within<Dated extends { date: LocalDate }>(
  items: readonly Dated[],
  { from, to }: DateRange,
): Dated[] {
  return items.filter(({ date }) => from <= date && date <= to);
}

/** Todos os dias de uma ponta à outra, com as duas incluídas. */
export function eachDay(from: LocalDate, to: LocalDate): LocalDate[] {
  const length = Math.max(0, daysBetween(from, to) + 1);
  return Array.from({ length }, (_, index) => addDays(from, index));
}

export function isLocalDate(text: string): text is LocalDate {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const time = Date.parse(`${text}T00:00:00Z`);
  return !Number.isNaN(time) && toLocalDate(time) === text;
}

function toLocalDate(utcMs: number): LocalDate {
  return new Date(utcMs).toISOString().slice(0, 10) as LocalDate;
}

function midnightUtc(date: LocalDate): number {
  return Date.parse(`${date}T00:00:00Z`);
}

function toEpochMs({ date, minute }: SalonMoment): number {
  return midnightUtc(date) + minute * MS_PER_MINUTE;
}
