// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { BookingRequest, Stamp } from './agenda';
import type { Appointment } from './appointment';
import { at } from './catalog.fixture';
import type { SalonRecords } from './records';
import type { SalonMoment } from './salon-time';
import type { WaitlistEntry } from './waitlist';

/** Quarta-feira, 30 de dezembro de 2026, às 10h. O dia 1º de janeiro cai na sexta. */
export const NOW: SalonMoment = { date: '2026-12-30', minute: at(10) };

export const emptyRecords: SalonRecords = {
  clients: [],
  appointments: [],
  blocks: [],
  waitlist: [],
};

export const anAppointment = (changes: Partial<Appointment> = {}): Appointment => ({
  id: 'a1',
  code: 'K7M4XQ',
  clientId: 'c1',
  professionalId: 'ana',
  serviceIds: ['cut'],
  hair: { type: '3B', length: 'medium' },
  date: '2026-12-31',
  startsAt: at(14),
  endsAt: at(15, 45),
  priceInCents: 11000,
  status: 'confirmed',
  origin: 'site',
  note: '',
  createdAt: NOW,
  remindedAt: null,
  ...changes,
});

export const aWaitlistEntry = (changes: Partial<WaitlistEntry> = {}): WaitlistEntry => ({
  id: 'w1',
  clientId: 'c1',
  hair: { type: '3B', length: 'medium' },
  serviceIds: ['cut'],
  professionalId: null,
  dates: ['2026-12-31'],
  periods: ['afternoon'],
  createdAt: NOW,
  invitedAt: null,
  ...changes,
});

export const aRequest = (changes: Partial<BookingRequest> = {}): BookingRequest => ({
  contact: { name: 'Jaqueline Moura', phone: '(88) 90000-0001' },
  hair: { type: '3B', length: 'medium' },
  serviceIds: ['cut'],
  slot: { date: '2026-12-31', startsAt: at(14), professionalId: 'ana' },
  note: '',
  ...changes,
});

export const aStamp = (id: string, changes: Partial<Stamp> = {}): Stamp => ({
  id,
  code: id.toUpperCase(),
  now: NOW,
  ...changes,
});
