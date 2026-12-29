// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { holdsTime, type Appointment } from './appointment';
import type { BusyPeriod } from './availability';
import type { Client } from './client';
import type { Interval } from './interval';
import type { LocalDate } from './salon-time';
import type { WaitlistEntry } from './waitlist';

/** Tempo fechado na agenda de alguém: curso, consulta, folga. */
export interface TimeBlock extends Interval {
  id: string;
  professionalId: string;
  date: LocalDate;
  reason: string;
}

/** Tudo que o salão guarda, menos o catálogo. */
export interface SalonRecords {
  clients: readonly Client[];
  appointments: readonly Appointment[];
  blocks: readonly TimeBlock[];
  waitlist: readonly WaitlistEntry[];
}

/** O que está ocupado, sem nome nem motivo. */
export function busyPeriods({
  appointments,
  blocks,
}: Pick<SalonRecords, 'appointments' | 'blocks'>): BusyPeriod[] {
  const anonymous = ({ professionalId, date, startsAt, endsAt }: TimeBlock | Appointment) => ({
    professionalId,
    date,
    startsAt,
    endsAt,
  });
  return [
    ...appointments
      .filter(holdsTime)
      .map((item) => ({ ...anonymous(item), kind: 'appointment' as const })),
    ...blocks.map((item) => ({ ...anonymous(item), kind: 'block' as const })),
  ];
}

export function findRecord<T extends { id: string }>(items: readonly T[], id: string): T {
  const found = items.find((item) => item.id === id);
  if (!found) throw new RangeError(`Registro desconhecido: ${id}`);
  return found;
}
