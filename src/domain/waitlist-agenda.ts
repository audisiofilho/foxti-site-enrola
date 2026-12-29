// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { STAFF_SLOT_RULES, bookAppointment, type Stamp } from './agenda';
import type { Appointment } from './appointment';
import type { Slot } from './availability';
import type { Catalog } from './catalog';
import { upsertClient, type Contact } from './client';
import { findRecord, type SalonRecords } from './records';
import { SalonRuleError } from './rule-error';
import type { WaitlistEntry } from './waitlist';

export interface WaitlistRequest extends Pick<
  WaitlistEntry,
  'hair' | 'serviceIds' | 'professionalId' | 'dates' | 'periods'
> {
  contact: Contact;
}

export function joinWaitlist(
  records: SalonRecords,
  request: WaitlistRequest,
  { id, now }: Pick<Stamp, 'id' | 'now'>,
): { records: SalonRecords; entry: WaitlistEntry } {
  const { contact, ...wish } = request;
  if (wish.serviceIds.length === 0 || wish.dates.length === 0 || wish.periods.length === 0) {
    throw new SalonRuleError('waitlist-incomplete');
  }
  const { clients, client } = upsertClient(records.clients, contact, wish.hair, id);
  const entry: WaitlistEntry = {
    ...wish,
    id,
    clientId: client.id,
    createdAt: now,
    invitedAt: null,
  };
  return { records: { ...records, clients, waitlist: [...records.waitlist, entry] }, entry };
}

export function removeFromWaitlist(records: SalonRecords, entryId: string): SalonRecords {
  return { ...records, waitlist: records.waitlist.filter(({ id }) => id !== entryId) };
}

/** Marca quem estava na lista de espera e tira o pedido dela da fila. */
export function bookFromWaitlist(
  records: SalonRecords,
  catalog: Catalog,
  entryId: string,
  slot: Slot,
  stamp: Stamp,
): { records: SalonRecords; appointment: Appointment } {
  const entry = findRecord(records.waitlist, entryId);
  const contact = findRecord(records.clients, entry.clientId);
  const booked = bookAppointment(
    records,
    catalog,
    { contact, hair: entry.hair, serviceIds: entry.serviceIds, slot, note: '' },
    { origin: 'waitlist', rules: STAFF_SLOT_RULES },
    stamp,
  );
  return { ...booked, records: removeFromWaitlist(booked.records, entryId) };
}
