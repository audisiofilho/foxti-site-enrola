// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { ClientAppointment } from '../domain/appointment';
import { findProfessional, findServices, type Catalog } from '../domain/catalog';
import { SALON_TIME_ZONE, instantOf } from '../domain/salon-time';
import { SALON_ADDRESS } from './salon-info';
import { formatCode, joinWords } from './words';

const REMIND_BEFORE = '-PT2H';
/** O formato iCalendar pede linhas de até 75 bytes, com a continuação recuada. */
const LONGEST_LINE_BYTES = 75;

interface Invite {
  title: string;
  description: string;
  startsAt: Date;
  endsAt: Date;
}

/** O conteúdo do arquivo .ics, que o calendário do celular e do computador entendem. */
export function createCalendarFile(appointment: ClientAppointment, catalog: Catalog): string {
  const { title, description, startsAt, endsAt } = describeInvite(appointment, catalog);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FoxTI//Enrola//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${appointment.code}@enrola`,
    `DTSTAMP:${toCalendarStamp(startsAt)}`,
    `DTSTART:${toCalendarStamp(startsAt)}`,
    `DTEND:${toCalendarStamp(endsAt)}`,
    `SUMMARY:${escapeText(title)}`,
    `DESCRIPTION:${escapeText(description)}`,
    `LOCATION:${escapeText(SALON_ADDRESS)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `TRIGGER:${REMIND_BEFORE}`,
    `DESCRIPTION:${escapeText(title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .flatMap(foldLine)
    .map((line) => `${line}\r\n`)
    .join('');
}

export function googleCalendarLink(appointment: ClientAppointment, catalog: Catalog): string {
  const { title, description, startsAt, endsAt } = describeInvite(appointment, catalog);
  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${toCalendarStamp(startsAt)}/${toCalendarStamp(endsAt)}`,
    details: description,
    location: SALON_ADDRESS,
    ctz: SALON_TIME_ZONE,
  });
  return `https://calendar.google.com/calendar/render?${query.toString()}`;
}

function describeInvite(appointment: ClientAppointment, catalog: Catalog): Invite {
  const { code, date, startsAt, endsAt, professionalId, serviceIds } = appointment;
  const services = findServices(catalog, serviceIds).map(({ name }) => name);
  const professional = findProfessional(catalog, professionalId).name;
  return {
    title: `Enrola: ${joinWords(services)} com ${professional}`,
    description: `Código da marcação: ${formatCode(code)}. Use no site para remarcar ou cancelar.`,
    startsAt: instantOf({ date, minute: startsAt }),
    endsAt: instantOf({ date, minute: endsAt }),
  };
}

/** 2026-12-31T17:30:00.000Z vira 20261231T173000Z. */
function toCalendarStamp(instant: Date): string {
  return instant.toISOString().replace(/[-:]|\.\d{3}/g, '');
}

function escapeText(text: string): string {
  return text.replace(/[\\;,]/g, (symbol) => `\\${symbol}`).replace(/\n/g, '\\n');
}

function foldLine(line: string): string[] {
  const encoder = new TextEncoder();
  const lines: string[] = [];
  let current = '';
  for (const letter of line) {
    const next = current + letter;
    if (encoder.encode(next).length > LONGEST_LINE_BYTES) {
      lines.push(current);
      current = ` ${letter}`;
    } else {
      current = next;
    }
  }
  return [...lines, current];
}
