// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import {
  canClientChange,
  holdsTime,
  nextStatuses,
  type Appointment,
  type AppointmentOrigin,
  type AppointmentStatus,
} from './appointment';
import { isSlotFree, type Slot, type SlotRules } from './availability';
import { findServices, professionalsWhoDo, type Catalog } from './catalog';
import { upsertClient, type Contact } from './client';
import type { HairProfile } from './hair';
import { durationOf, overlaps } from './interval';
import { quoteServices } from './quote';
import { busyPeriods, findRecord, type SalonRecords, type TimeBlock } from './records';
import { SalonRuleError } from './rule-error';
import type { SalonMoment } from './salon-time';

export interface BookingRequest {
  contact: Contact;
  hair: HairProfile;
  serviceIds: readonly string[];
  slot: Slot;
  note: string;
}

/** Identificador, código e hora vêm de quem grava, para a regra continuar sem relógio nem sorteio. */
export interface Stamp {
  id: string;
  code: string;
  now: SalonMoment;
}

/** Na recepção não há antecedência mínima nem respiro: quem está no balcão decide o encaixe. */
export const STAFF_SLOT_RULES: SlotRules = {
  bufferMinutes: 0,
  minNoticeMinutes: 0,
  maxDaysAhead: 365,
};

export interface BookingTerms {
  origin: AppointmentOrigin;
  rules: SlotRules;
}

export function bookAppointment(
  records: SalonRecords,
  catalog: Catalog,
  request: BookingRequest,
  { origin, rules }: BookingTerms,
  stamp: Stamp,
): { records: SalonRecords; appointment: Appointment } {
  const services = findServices(catalog, request.serviceIds);
  if (services.length === 0 || services.some((service) => !service.isActive)) {
    throw new SalonRuleError('service-unavailable');
  }
  const { minutes, priceInCents } = quoteServices(services, request.hair);
  assertSlotFree(records, catalog, request, minutes, rules, stamp.now);

  const { clients, client } = upsertClient(
    records.clients,
    request.contact,
    request.hair,
    stamp.id,
  );
  const { slot } = request;
  const appointment: Appointment = {
    id: stamp.id,
    code: stamp.code,
    clientId: client.id,
    professionalId: slot.professionalId,
    serviceIds: request.serviceIds,
    hair: request.hair,
    date: slot.date,
    startsAt: slot.startsAt,
    endsAt: slot.startsAt + minutes,
    priceInCents,
    status: 'confirmed',
    origin,
    note: request.note.trim(),
    createdAt: stamp.now,
    remindedAt: null,
  };
  return {
    records: { ...records, clients, appointments: [...records.appointments, appointment] },
    appointment,
  };
}

/** Muda dia, hora ou pessoa. O tempo e o preço combinados continuam os mesmos. */
export function rescheduleAppointment(
  records: SalonRecords,
  catalog: Catalog,
  appointmentId: string,
  slot: Slot,
  rules: SlotRules,
  now: SalonMoment,
): SalonRecords {
  const appointment = findRecord(records.appointments, appointmentId);
  if (appointment.status !== 'confirmed') throw new SalonRuleError('appointment-closed');

  const minutes = durationOf(appointment);
  const others = {
    ...records,
    appointments: records.appointments.filter(({ id }) => id !== appointmentId),
  };
  const { serviceIds } = appointment;
  assertSlotFree(others, catalog, { serviceIds, slot }, minutes, rules, now);

  return updateAppointment(records, appointmentId, {
    ...slot,
    endsAt: slot.startsAt + minutes,
    // O lembrete mandado falava do horário antigo.
    remindedAt: null,
  });
}

export function changeStatus(
  records: SalonRecords,
  appointmentId: string,
  next: AppointmentStatus,
  now: SalonMoment,
): SalonRecords {
  const appointment = findRecord(records.appointments, appointmentId);
  if (!nextStatuses(appointment, now).includes(next)) {
    throw new SalonRuleError('transition-not-allowed');
  }
  const takesTimeBack = !holdsTime(appointment) && holdsTime({ status: next });
  if (takesTimeBack && isTimeTaken(records, appointment)) throw new SalonRuleError('slot-taken');
  return updateAppointment(records, appointmentId, { status: next });
}

/** Acha o atendimento pelo código e confere se a cliente ainda pode mexer nele. */
export function assertClientCanChange(
  records: Pick<SalonRecords, 'appointments'>,
  catalog: Catalog,
  code: string,
  now: SalonMoment,
): Appointment {
  const appointment = findByCode(records, code);
  if (appointment.status !== 'confirmed') throw new SalonRuleError('appointment-closed');
  if (!canClientChange(appointment, catalog.policy, now)) {
    throw new SalonRuleError('deadline-passed');
  }
  return appointment;
}

export function findByCode(
  { appointments }: Pick<SalonRecords, 'appointments'>,
  code: string,
): Appointment {
  const appointment = appointments.find((item) => item.code === code);
  if (!appointment) throw new SalonRuleError('code-not-found');
  return appointment;
}

export function addBlock(records: SalonRecords, block: TimeBlock): SalonRecords {
  if (isTimeTaken(records, block)) throw new SalonRuleError('block-over-appointment');
  return { ...records, blocks: [...records.blocks, block] };
}

export function updateAppointment(
  records: SalonRecords,
  appointmentId: string,
  changes: Partial<Appointment>,
): SalonRecords {
  return {
    ...records,
    appointments: records.appointments.map((item) =>
      item.id === appointmentId ? { ...item, ...changes } : item,
    ),
  };
}

function assertSlotFree(
  records: SalonRecords,
  catalog: Catalog,
  { serviceIds, slot }: Pick<BookingRequest, 'serviceIds' | 'slot'>,
  durationMinutes: number,
  rules: SlotRules,
  now: SalonMoment,
): void {
  const isFree = isSlotFree(slot, {
    professionals: professionalsWhoDo(catalog, serviceIds),
    busy: busyPeriods(records),
    closures: catalog.closures,
    rules,
    durationMinutes,
    now,
  });
  if (!isFree) throw new SalonRuleError('slot-taken');
}

/** Alguém já ocupa esse pedaço da agenda dessa pessoa? */
function isTimeTaken(
  { appointments }: Pick<SalonRecords, 'appointments'>,
  period: Omit<TimeBlock, 'id' | 'reason'>,
): boolean {
  return appointments.some(
    (item) =>
      item.professionalId === period.professionalId &&
      item.date === period.date &&
      holdsTime(item) &&
      overlaps(item, period),
  );
}
