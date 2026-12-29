// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { holdsTime, type Appointment } from './appointment';
import { freeIntervals, type Occupancy } from './availability';
import type { Professional } from './catalog';
import { durationOf } from './interval';
import type { LocalDate } from './salon-time';

export interface DateRange {
  from: LocalDate;
  to: LocalDate;
}

export interface Workload {
  professionalId: string;
  bookedMinutes: number;
  /** Jornada menos almoço, folga e bloqueio. */
  availableMinutes: number;
  /** De 0 a 1. */
  occupancy: number;
}

export interface Attendance {
  done: number;
  noShows: number;
  /** De 0 a 1, sobre quem devia ter vindo. */
  noShowRate: number;
}

export interface ServiceDemand {
  serviceId: string;
  bookings: number;
}

export interface Revenue {
  earnedInCents: number;
  bookedInCents: number;
}

export interface Recovery {
  bookings: number;
  priceInCents: number;
}

export function within(
  appointments: readonly Appointment[],
  { from, to }: DateRange,
): Appointment[] {
  return appointments.filter(({ date }) => from <= date && date <= to);
}

/** Quanto da jornada de cada pessoa está tomado por atendimento. */
export function workloadOf(
  professional: Professional,
  dates: readonly LocalDate[],
  appointments: readonly Appointment[],
  { busy, closures }: Occupancy,
): Workload {
  const blocks = busy.filter(({ kind }) => kind === 'block');
  const availableMinutes = sum(
    dates.flatMap((date) =>
      freeIntervals(professional, date, { busy: blocks, closures }, 0).map(durationOf),
    ),
  );
  const bookedMinutes = sum(
    appointments
      .filter(
        (item) =>
          item.professionalId === professional.id && dates.includes(item.date) && holdsTime(item),
      )
      .map(durationOf),
  );
  return {
    professionalId: professional.id,
    bookedMinutes,
    availableMinutes,
    occupancy: ratio(bookedMinutes, availableMinutes),
  };
}

export function attendanceOf(appointments: readonly Appointment[]): Attendance {
  const done = appointments.filter(({ status }) => status === 'done').length;
  const noShows = appointments.filter(({ status }) => status === 'noShow').length;
  return { done, noShows, noShowRate: ratio(noShows, done + noShows) };
}

/** Serviços do mais pedido ao menos pedido, sem contar o que foi cancelado. */
export function rankServices(appointments: readonly Appointment[]): ServiceDemand[] {
  const bookings = new Map<string, number>();
  for (const { status, serviceIds } of appointments) {
    if (status === 'cancelled') continue;
    for (const id of serviceIds) bookings.set(id, (bookings.get(id) ?? 0) + 1);
  }
  return [...bookings]
    .map(([serviceId, count]) => ({ serviceId, bookings: count }))
    .toSorted((a, b) => b.bookings - a.bookings || a.serviceId.localeCompare(b.serviceId));
}

/** O que já foi atendido e o que ainda está marcado. Falta e cancelamento ficam de fora. */
export function revenueOf(appointments: readonly Appointment[]): Revenue {
  const held = appointments.filter(holdsTime);
  const priceOf = (items: readonly Appointment[]) => sum(items.map((item) => item.priceInCents));
  return {
    earnedInCents: priceOf(held.filter(({ status }) => status === 'done')),
    bookedInCents: priceOf(held.filter(({ status }) => status !== 'done')),
  };
}

/** Horário vago que a lista de espera transformou em atendimento. */
export function recoveredByWaitlist(appointments: readonly Appointment[]): Recovery {
  const recovered = appointments.filter((item) => item.origin === 'waitlist' && holdsTime(item));
  return {
    bookings: recovered.length,
    priceInCents: sum(recovered.map((item) => item.priceInCents)),
  };
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function ratio(part: number, whole: number): number {
  return whole === 0 ? 0 : part / whole;
}
