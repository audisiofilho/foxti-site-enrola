// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { byStart, type Appointment } from './appointment';
import type { HairProfile } from './hair';
import { SalonRuleError } from './rule-error';

export interface Contact {
  name: string;
  /** Só os números, com DDD: 88900000000. */
  phone: string;
}

export interface Client extends Contact {
  id: string;
  hair: HairProfile;
  /** Recado interno do salão. A cliente não vê. */
  salonNote: string;
}

export interface ClientSummary {
  visits: number;
  noShows: number;
  spentInCents: number;
  last: Appointment | null;
  next: Appointment | null;
}

export type ContactField = keyof Contact;

const NAME_MIN_LETTERS = 2;
const BRAZIL_CODE = '55';
const PHONE_WITH_AREA_CODE = /^[1-9]{2}(9\d{8}|[2-5]\d{7})$/;

/** Fica só com os números e tira o 55 de quem cola o telefone com código do país. */
export function normalizePhone(typed: string): string {
  const digits = typed.replace(/\D/g, '');
  const hasCountryCode = digits.length >= 12 && digits.startsWith(BRAZIL_CODE);
  return hasCountryCode ? digits.slice(BRAZIL_CODE.length) : digits;
}

export function normalizeContact({ name, phone }: Contact): Contact {
  return { name: name.trim().replace(/\s+/g, ' '), phone: normalizePhone(phone) };
}

/** Campos que precisam de conserto antes de marcar. */
export function contactProblems(contact: Contact): ContactField[] {
  const { name, phone } = normalizeContact(contact);
  const problems: ContactField[] = [];
  if (name.replace(/[^\p{L}]/gu, '').length < NAME_MIN_LETTERS) problems.push('name');
  if (!PHONE_WITH_AREA_CODE.test(phone)) problems.push('phone');
  return problems;
}

/**
 * É a mesma cliente quando nome e telefone batem. Só o telefone não basta: mãe e filha marcam do
 * mesmo aparelho, e cada uma tem o próprio cabelo.
 */
export function isSameClient(a: Contact, b: Contact): boolean {
  return a.phone === b.phone && searchKey(a.name) === searchKey(b.name);
}

/** Acha a ficha de quem está marcando, ou abre uma. O cabelo da ficha passa a ser o de agora. */
export function upsertClient(
  clients: readonly Client[],
  typed: Contact,
  hair: HairProfile,
  newId: string,
): { clients: readonly Client[]; client: Client } {
  if (contactProblems(typed).length > 0) throw new SalonRuleError('contact-invalid');
  const contact = normalizeContact(typed);
  const known = clients.find((client) => isSameClient(client, contact));
  if (!known) {
    const client: Client = { ...contact, id: newId, hair, salonNote: '' };
    return { clients: [...clients, client], client };
  }
  const client = { ...known, hair };
  return { clients: clients.map((item) => (item.id === known.id ? client : item)), client };
}

/** Texto sem acento e sem maiúscula, para comparar e buscar. */
export function searchKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

export function summarizeClient(
  clientId: string,
  appointments: readonly Appointment[],
): ClientSummary {
  const own = appointments.filter((item) => item.clientId === clientId).toSorted(byStart);
  const done = own.filter((item) => item.status === 'done');
  return {
    visits: done.length,
    noShows: own.filter((item) => item.status === 'noShow').length,
    spentInCents: done.reduce((total, item) => total + item.priceInCents, 0),
    last: done.at(-1) ?? null,
    next: own.find((item) => item.status === 'confirmed') ?? null,
  };
}
