// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { Appointment, ClientAppointment } from '../domain/appointment';
import type { Slot } from '../domain/availability';
import { findProfessional, findServices, type Catalog } from '../domain/catalog';
import type { WaitlistMatch } from '../domain/openings';
import { formatDay, formatDuration, formatTime } from './when';
import { formatCode, formatPrice, joinWords } from './words';
import { SALON_STREET } from './salon-info';

/** Para a cliente guardar ou mandar para alguém. */
export function bookingMessage(appointment: ClientAppointment, catalog: Catalog): string {
  const { code, priceInCents } = appointment;
  return [
    `Marquei no Enrola: ${servicesOf(appointment, catalog)}, ${whenAndWho(appointment, catalog)}.`,
    `Fica na ${SALON_STREET}. Dá ${formatPrice(priceInCents)}.`,
    `Código para remarcar ou cancelar: ${formatCode(code)}.`,
  ].join('\n');
}

/** Para o salão lembrar quem vem amanhã. */
export function reminderMessage(
  appointment: Appointment,
  clientName: string,
  catalog: Catalog,
): string {
  const { startsAt, endsAt, code } = appointment;
  return [
    `Oi, ${firstName(clientName)}! Aqui é do Enrola.`,
    `Seu horário é ${whenAndWho(appointment, catalog)}: ${servicesOf(appointment, catalog)}. Leva ${formatDuration(endsAt - startsAt)}.`,
    'Você confirma?',
    `Se precisar mudar, use o código ${formatCode(code)} no site.`,
  ].join('\n');
}

/** Para o salão oferecer um espaço vago a quem está na lista de espera. */
export function openingMessage(
  { entry, slot, quote }: WaitlistMatch,
  clientName: string,
  catalog: Catalog,
): string {
  return [
    `Oi, ${firstName(clientName)}! Aqui é do Enrola.`,
    `Abriu um horário do jeito que você pediu: ${whenAndWho(slot, catalog)}.`,
    `É para ${servicesOf(entry, catalog)}, leva ${formatDuration(quote.minutes)} e dá ${formatPrice(quote.priceInCents)}.`,
    'Quer ficar com ele? Me responde aqui que eu marco.',
  ].join('\n');
}

/** Sem telefone, o WhatsApp abre e pergunta para quem mandar. É o caso da demonstração. */
export function whatsAppLink(text: string, phone: string | null): string {
  const recipient = phone ? `55${phone}` : '';
  return `https://wa.me/${recipient}?text=${encodeURIComponent(text)}`;
}

function whenAndWho({ date, startsAt, professionalId }: Slot, catalog: Catalog): string {
  const { name } = findProfessional(catalog, professionalId);
  return `${formatDay(date)}, às ${formatTime(startsAt)}, com ${name}`;
}

function servicesOf({ serviceIds }: { serviceIds: readonly string[] }, catalog: Catalog): string {
  return joinWords(findServices(catalog, serviceIds).map(({ name }) => name.toLowerCase()));
}

function firstName(fullName: string): string {
  return fullName.split(' ')[0] ?? fullName;
}
