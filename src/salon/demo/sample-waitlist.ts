// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { Catalog } from '../../domain/catalog';
import type { Client } from '../../domain/client';
import { closureOn } from '../../domain/holidays';
import { findOpenings, matchOpening, type Opening } from '../../domain/openings';
import { SLOT_MINUTES } from '../../domain/quote';
import { busyPeriods, type SalonRecords } from '../../domain/records';
import { addDays, eachDay, type LocalDate, type SalonMoment } from '../../domain/salon-time';
import { periodOf, type DayPeriod, type WaitlistEntry } from '../../domain/waitlist';
import type { Draw } from './draw';
import { suitsHair } from './sample-agenda';
import { REGULAR_CLIENTS } from './sample-clients';

/** Quantas pessoas da lista cabem em cada espaço vago, do mais próximo ao mais distante. */
const PEOPLE_PER_OPENING = [3, 2];
/** Pedidos de outros dias, que ainda esperam uma vaga. */
const STILL_WAITING = 3;
const ORDERS: readonly (readonly string[])[] = [
  ['corte'],
  ['hidratacao', 'finalizacao'],
  ['finalizacao'],
  ['raiz'],
  ['tranca'],
];

interface Wish extends Pick<WaitlistEntry, 'serviceIds' | 'dates' | 'periods'> {
  client: Client;
}

/** Põe na lista gente que cabe nos espaços vagos e gente que ainda vai esperar. */
export function createSampleWaitlist(
  records: SalonRecords,
  catalog: Catalog,
  now: SalonMoment,
  draw: Draw,
): WaitlistEntry[] {
  const { closures } = catalog;
  const occupancy = { busy: busyPeriods(records), closures };
  const openings = findOpenings(records.appointments, catalog, occupancy, now);
  const people = clientsWithoutBooking(records, now.date);
  const quotas = [...PEOPLE_PER_OPENING];
  const wishes: Wish[] = [];

  for (const opening of openings) {
    const [quota] = quotas;
    if (quota === undefined) break;
    const fitting = people
      .filter((client) => !wishes.some((wish) => wish.client === client))
      .flatMap((client) => findWishThatFits(opening, client, catalog, now, draw))
      .slice(0, quota);
    if (fitting.length === quota) quotas.shift();
    wishes.push(...fitting);
  }

  const laterDays = eachDay(addDays(now.date, 5), addDays(now.date, 11)).filter(
    (date) => !closureOn(date, closures),
  );
  const patient = people
    .filter((client) => !wishes.some((wish) => wish.client === client))
    .slice(0, STILL_WAITING)
    .map((client): Wish => {
      const serviceIds = draw.pick(ORDERS.filter((order) => suitsHair(order, client)));
      return { client, serviceIds, dates: laterDays.slice(0, 3), periods: ['morning', 'evening'] };
    });
  return [...wishes, ...patient].map((wish, position) => toEntry(wish, now, position));
}

/** O primeiro pedido, entre os mais comuns, que cabe naquele espaço com o cabelo daquela pessoa. */
function findWishThatFits(
  opening: Opening,
  client: Client,
  catalog: Catalog,
  now: SalonMoment,
  draw: Draw,
): Wish[] {
  const firstChoice = draw.integer(0, ORDERS.length - 1);
  const orders = [...ORDERS.slice(firstChoice), ...ORDERS.slice(0, firstChoice)].filter((order) =>
    suitsHair(order, client),
  );
  const wishes = orders.map((serviceIds): Wish => ({
    client,
    serviceIds,
    dates: [opening.date],
    periods: periodsOf(opening),
  }));
  const fits = (wish: Wish) =>
    matchOpening(opening, [toEntry(wish, now, 0)], catalog, now).length > 0;
  return wishes.filter(fits).slice(0, 1);
}

function periodsOf({ startsAt, endsAt }: Opening): DayPeriod[] {
  return [...new Set([periodOf(startsAt), periodOf(endsAt - SLOT_MINUTES)])];
}

function clientsWithoutBooking(
  { clients, appointments }: SalonRecords,
  today: LocalDate,
): Client[] {
  const booked = new Set(
    appointments.filter(({ date }) => date >= today).map(({ clientId }) => clientId),
  );
  return clients.slice(0, REGULAR_CLIENTS * 2).filter(({ id }) => !booked.has(id));
}

function toEntry({ client, ...wish }: Wish, now: SalonMoment, position: number): WaitlistEntry {
  return {
    ...wish,
    id: `exemplo-w${position + 1}`,
    clientId: client.id,
    hair: client.hair,
    professionalId: null,
    createdAt: { date: addDays(now.date, position - 8), minute: 9 * 60 + position * 47 },
    invitedAt: null,
  };
}
