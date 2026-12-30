// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { Appointment, AppointmentOrigin } from '../../domain/appointment';
import { freeIntervals, type BusyPeriod } from '../../domain/availability';
import { createBookingCode } from '../../domain/booking-code';
import { findServices, type Catalog, type Professional } from '../../domain/catalog';
import type { Client } from '../../domain/client';
import { familyOf } from '../../domain/hair';
import { quoteServices, roundUpToSlot, type Quote } from '../../domain/quote';
import { busyPeriods, type SalonRecords } from '../../domain/records';
import { addDays, type LocalDate, type MinuteOfDay } from '../../domain/salon-time';
import type { Draw } from './draw';
import { REGULAR_CLIENTS } from './sample-clients';

const DAYS_BETWEEN_VISITS = 6;
const REGULAR_CLIENT_WEIGHT = 3;
const NOTE_PROBABILITY = 0.1;

const ORDERS: readonly { serviceIds: readonly string[]; weight: number }[] = [
  { serviceIds: ['corte'], weight: 22 },
  { serviceIds: ['finalizacao'], weight: 14 },
  { serviceIds: ['hidratacao', 'finalizacao'], weight: 14 },
  { serviceIds: ['raiz'], weight: 9 },
  { serviceIds: ['hidratacao'], weight: 8 },
  { serviceIds: ['tranca'], weight: 8 },
  { serviceIds: ['reconstrucao'], weight: 6 },
  { serviceIds: ['penteado'], weight: 5 },
  { serviceIds: ['transicao'], weight: 5 },
  { serviceIds: ['franja'], weight: 5 },
  { serviceIds: ['luzes'], weight: 4 },
];

const ORIGINS: readonly { origin: AppointmentOrigin; weight: number }[] = [
  { origin: 'site', weight: 60 },
  { origin: 'panel', weight: 32 },
  { origin: 'waitlist', weight: 8 },
];

const NOTES = [
  'Quero tirar só as pontas.',
  'Posso levar minha filha de 4 anos?',
  'Moro no sítio, chego em cima da hora.',
  'Tenho uma festa no sábado.',
  'Queria uma ideia de franja.',
  'Primeira vez. Meu cabelo ainda tem química nas pontas.',
];

export interface DayRhythm {
  load: number;
  gaps: readonly number[];
}

interface Order extends Quote {
  client: Client;
  serviceIds: readonly string[];
}

/** Enche a agenda de exemplo em volta do que já existe, com as mesmas regras do salão de verdade. */
export class SampleAgenda {
  readonly #clients: readonly Client[];
  readonly #busyBefore: readonly BusyPeriod[];
  readonly #catalog: Catalog;
  readonly #draw: Draw;
  readonly #appointments: Appointment[];
  readonly #regulars: ReadonlySet<Client>;
  /** A partir de que dia cada cliente pode voltar. */
  readonly #restedOn = new Map<string, LocalDate>();

  constructor(records: SalonRecords, catalog: Catalog, draw: Draw) {
    this.#clients = records.clients;
    this.#busyBefore = busyPeriods(records);
    this.#catalog = catalog;
    this.#draw = draw;
    this.#appointments = [...records.appointments];
    this.#regulars = new Set(records.clients.slice(0, REGULAR_CLIENTS));
  }

  get appointments(): readonly Appointment[] {
    return this.#appointments;
  }

  /** `load` é a parte da jornada que deve ficar tomada; `gaps`, o tamanho das folgas entre elas. */
  fillDay(date: LocalDate, { load, gaps }: DayRhythm): void {
    for (const professional of this.#catalog.professionals) {
      for (const free of this.#freeIntervals(professional, date)) {
        let startsAt = roundUpToSlot(free.startsAt);
        while (startsAt < free.endsAt) {
          const order = this.#draw.chance(load)
            ? this.#drawOrder(professional, date, free.endsAt - startsAt)
            : null;
          if (order) this.#add(order, professional, date, startsAt);
          startsAt += order
            ? roundUpToSlot(order.minutes + this.#catalog.policy.bufferMinutes)
            : this.#draw.pick(gaps);
        }
      }
    }
  }

  /** Cada dia de cada profissional é preenchido uma vez, então só conta o que já existia antes. */
  #freeIntervals(professional: Professional, date: LocalDate) {
    const { closures, policy } = this.#catalog;
    const occupancy = { busy: this.#busyBefore, closures };
    return freeIntervals(professional, date, occupancy, policy.bufferMinutes);
  }

  #drawOrder(professional: Professional, date: LocalDate, availableMinutes: number): Order | null {
    const client = this.#drawClient(date);
    const possible = ORDERS.flatMap(({ serviceIds, weight }) => {
      const isDone = serviceIds.every((id) => professional.serviceIds.includes(id));
      if (!isDone || !suitsHair(serviceIds, client)) return [];
      const quote = quoteServices(findServices(this.#catalog, serviceIds), client.hair);
      return quote.minutes <= availableMinutes ? [{ client, serviceIds, weight, ...quote }] : [];
    });
    return possible.length > 0 ? this.#draw.pickWeighted(possible, (order) => order.weight) : null;
  }

  /** As clientes de sempre aparecem mais, e ninguém volta antes de alguns dias. */
  #drawClient(date: LocalDate): Client {
    const rested = this.#clients.filter(({ id }) => (this.#restedOn.get(id) ?? date) <= date);
    return this.#draw.pickWeighted(rested, (client) =>
      this.#regulars.has(client) ? REGULAR_CLIENT_WEIGHT : 1,
    );
  }

  #add(order: Order, professional: Professional, date: LocalDate, startsAt: MinuteOfDay): void {
    const draw = this.#draw;
    this.#restedOn.set(order.client.id, addDays(date, DAYS_BETWEEN_VISITS));
    this.#appointments.push({
      id: `exemplo-a${this.#appointments.length + 1}`,
      code: createBookingCode(draw.next),
      clientId: order.client.id,
      professionalId: professional.id,
      serviceIds: order.serviceIds,
      hair: order.client.hair,
      date,
      startsAt,
      endsAt: startsAt + order.minutes,
      priceInCents: order.priceInCents,
      status: 'confirmed',
      origin: draw.pickWeighted(ORIGINS, ({ weight }) => weight).origin,
      note: draw.chance(NOTE_PROBABILITY) ? draw.pick(NOTES) : '',
      createdAt: { date: addDays(date, -draw.integer(2, 12)), minute: draw.integer(480, 1260) },
      remindedAt: null,
    });
  }
}

/** Trança nagô é pedido de cabelo mais fechado. */
export function suitsHair(serviceIds: readonly string[], { hair }: Client): boolean {
  return !serviceIds.includes('tranca') || hair.type === '3C' || familyOf(hair.type) === 'coily';
}
