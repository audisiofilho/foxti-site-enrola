// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { SalonPolicy } from './catalog';
import type { HairProfile } from './hair';
import type { Interval } from './interval';
import { minutesBetween, type LocalDate, type SalonMoment } from './salon-time';

export const APPOINTMENT_STATUSES = [
  'confirmed',
  'arrived',
  'inService',
  'done',
  'noShow',
  'cancelled',
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

/** Por onde o atendimento entrou na agenda. */
export type AppointmentOrigin = 'site' | 'panel' | 'waitlist';

export interface Appointment extends Interval {
  id: string;
  /** Código que a cliente usa para achar, remarcar e cancelar. */
  code: string;
  clientId: string;
  professionalId: string;
  serviceIds: readonly string[];
  /** O cabelo como estava na marcação, mesmo que a ficha mude depois. */
  hair: HairProfile;
  date: LocalDate;
  /** O preço combinado na marcação. Mudar a tabela não muda o que já foi marcado. */
  priceInCents: number;
  status: AppointmentStatus;
  origin: AppointmentOrigin;
  note: string;
  createdAt: SalonMoment;
  remindedAt: SalonMoment | null;
}

/** O que a cliente vê do próprio atendimento. Sem ficha, telefone nem origem. */
export interface ClientAppointment extends Pick<
  Appointment,
  | 'code'
  | 'professionalId'
  | 'serviceIds'
  | 'hair'
  | 'date'
  | 'startsAt'
  | 'endsAt'
  | 'priceInCents'
  | 'status'
  | 'note'
> {
  clientName: string;
}

/** Lista o que pode sair, em vez de tirar o que não pode: campo novo nasce escondido. */
export function toClientView(appointment: Appointment, clientName: string): ClientAppointment {
  return {
    clientName,
    code: appointment.code,
    professionalId: appointment.professionalId,
    serviceIds: appointment.serviceIds,
    hair: appointment.hair,
    date: appointment.date,
    startsAt: appointment.startsAt,
    endsAt: appointment.endsAt,
    priceInCents: appointment.priceInCents,
    status: appointment.status,
    note: appointment.note,
  };
}

/** De cada situação, para onde dá para ir. Concluído e cancelado são o fim da linha. */
const NEXT_STATUSES: Readonly<Record<AppointmentStatus, readonly AppointmentStatus[]>> = {
  confirmed: ['arrived', 'noShow', 'cancelled'],
  arrived: ['inService', 'confirmed', 'cancelled'],
  inService: ['done', 'arrived'],
  noShow: ['arrived'],
  done: [],
  cancelled: [],
};

const RELEASED: readonly AppointmentStatus[] = ['cancelled', 'noShow'];

/** Falta e cancelamento devolvem o horário para a agenda. */
export function holdsTime({ status }: Pick<Appointment, 'status'>): boolean {
  return !RELEASED.includes(status);
}

/** Situações possíveis agora, conforme a situação atual e o relógio do salão. */
export function nextStatuses(
  appointment: Pick<Appointment, 'status' | 'date' | 'startsAt'>,
  now: SalonMoment,
): AppointmentStatus[] {
  const isToday = appointment.date === now.date;
  const hasStarted = minutesUntilStart(appointment, now) <= 0;
  return NEXT_STATUSES[appointment.status].filter((next) => {
    if (next === 'arrived') return isToday;
    if (next === 'noShow') return hasStarted;
    return true;
  });
}

export function minutesUntilStart(
  { date, startsAt }: Pick<Appointment, 'date' | 'startsAt'>,
  now: SalonMoment,
): number {
  return minutesBetween(now, { date, minute: startsAt });
}

/** A própria cliente só mexe no que ainda está confirmado e dentro do prazo do salão. */
export function canClientChange(
  appointment: Pick<Appointment, 'status' | 'date' | 'startsAt'>,
  policy: Pick<SalonPolicy, 'changeDeadlineMinutes'>,
  now: SalonMoment,
): boolean {
  return (
    appointment.status === 'confirmed' &&
    minutesUntilStart(appointment, now) >= policy.changeDeadlineMinutes
  );
}

/** Confirmada, já passou da hora e da tolerância, e ninguém chegou. */
export function isLate(
  appointment: Pick<Appointment, 'status' | 'date' | 'startsAt'>,
  policy: Pick<SalonPolicy, 'lateToleranceMinutes'>,
  now: SalonMoment,
): boolean {
  return (
    appointment.status === 'confirmed' &&
    -minutesUntilStart(appointment, now) > policy.lateToleranceMinutes
  );
}

export function byStart(
  a: Pick<Appointment, 'date' | 'startsAt'>,
  b: Pick<Appointment, 'date' | 'startsAt'>,
): number {
  return a.date.localeCompare(b.date) || a.startsAt - b.startsAt;
}
