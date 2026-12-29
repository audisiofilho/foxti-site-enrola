// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import {
  STAFF_SLOT_RULES,
  addBlock,
  assertClientCanChange,
  bookAppointment,
  changeStatus,
  findByCode,
  rescheduleAppointment,
  updateAppointment,
} from '../../domain/agenda';
import { toClientView } from '../../domain/appointment';
import { busyPeriods, findRecord } from '../../domain/records';
import { within } from '../../domain/salon-time';
import { bookFromWaitlist, joinWaitlist, removeFromWaitlist } from '../../domain/waitlist-agenda';
import type { BookingDesk, Salon, StaffDesk } from '../salon';
import { DemoLedger, type LedgerParts } from './demo-ledger';
import { sampleCatalog } from './sample-catalog';

/** O salão de demonstração: as regras de verdade, com os dados guardados neste navegador. */
export function createDemoSalon(parts: LedgerParts): Salon {
  const ledger = new DemoLedger(parts);
  return {
    initialCatalog: sampleCatalog,
    now: () => ledger.now(),
    loadCatalog: () => ledger.read(({ catalog }) => catalog),
    subscribe: (onChange) => ledger.subscribe(onChange),
    booking: createBookingDesk(ledger),
    staff: createStaffDesk(ledger),
    session: {
      isSignedIn: () => Promise.resolve(true),
      signIn: () => Promise.resolve(),
      signOut: () => Promise.resolve(),
    },
    demo: { restart: () => ledger.restart() },
  };
}

function createBookingDesk(ledger: DemoLedger): BookingDesk {
  const findOwn = (code: string) =>
    ledger.read(({ records }) => {
      const appointment = findByCode(records, code);
      return toClientView(appointment, findRecord(records.clients, appointment.clientId).name);
    });

  return {
    loadBusyPeriods: (range) =>
      ledger.read(({ records }) =>
        busyPeriods({
          appointments: within(records.appointments, range),
          blocks: within(records.blocks, range),
        }),
      ),
    book: async (request) => {
      const { code } = await ledger.book((records, catalog, stamp) =>
        bookAppointment(
          records,
          catalog,
          request,
          { origin: 'site', rules: catalog.policy },
          stamp,
        ),
      );
      return findOwn(code);
    },
    findByCode: findOwn,
    reschedule: async (code, slot) => {
      await ledger.change((records, catalog, { now }) => {
        const { id } = assertClientCanChange(records, catalog, code, now);
        return rescheduleAppointment(records, catalog, id, slot, catalog.policy, now);
      });
      return findOwn(code);
    },
    cancel: async (code) => {
      await ledger.change((records, catalog, { now }) => {
        const { id } = assertClientCanChange(records, catalog, code, now);
        return changeStatus(records, id, 'cancelled', now);
      });
      return findOwn(code);
    },
    joinWaitlist: (request) =>
      ledger.change((records, _catalog, stamp) => joinWaitlist(records, request, stamp).records),
  };
}

function createStaffDesk(ledger: DemoLedger): StaffDesk {
  const replaceById = <Item extends { id: string }>(items: readonly Item[], changed: Item) =>
    items.map((item) => (item.id === changed.id ? changed : item));

  return {
    loadRecords: (range) =>
      ledger.read(({ records }) => ({
        ...records,
        appointments: within(records.appointments, range),
        blocks: within(records.blocks, range),
      })),
    book: (request) =>
      ledger.book((records, catalog, stamp) =>
        bookAppointment(
          records,
          catalog,
          request,
          { origin: 'panel', rules: STAFF_SLOT_RULES },
          stamp,
        ),
      ),
    reschedule: (id, slot) =>
      ledger.change((records, catalog, { now }) =>
        rescheduleAppointment(records, catalog, id, slot, STAFF_SLOT_RULES, now),
      ),
    changeStatus: (id, next) =>
      ledger.change((records, _catalog, { now }) => changeStatus(records, id, next, now)),
    markReminded: (id, isReminded) =>
      ledger.change((records, _catalog, { now }) =>
        updateAppointment(records, id, { remindedAt: isReminded ? now : null }),
      ),
    addBlock: (block) =>
      ledger.change((records, _catalog, { id }) => addBlock(records, { ...block, id })),
    removeBlock: (blockId) =>
      ledger.change((records) => ({
        ...records,
        blocks: records.blocks.filter(({ id }) => id !== blockId),
      })),
    markInvited: (entryId) =>
      ledger.change((records, _catalog, { now }) => ({
        ...records,
        waitlist: records.waitlist.map((entry) =>
          entry.id === entryId ? { ...entry, invitedAt: now } : entry,
        ),
      })),
    bookFromWaitlist: (entryId, slot) =>
      ledger.book((records, catalog, stamp) =>
        bookFromWaitlist(records, catalog, entryId, slot, stamp),
      ),
    removeFromWaitlist: (entryId) =>
      ledger.change((records) => removeFromWaitlist(records, entryId)),
    saveClient: (client) =>
      ledger.change((records) => ({ ...records, clients: replaceById(records.clients, client) })),
    saveService: (service) =>
      ledger.changeCatalog((catalog) => ({
        ...catalog,
        services: replaceById(catalog.services, service),
      })),
    saveProfessional: (professional) =>
      ledger.changeCatalog((catalog) => ({
        ...catalog,
        professionals: replaceById(catalog.professionals, professional),
      })),
    savePolicy: (policy) => ledger.changeCatalog((catalog) => ({ ...catalog, policy })),
    saveClosures: (closures) => ledger.changeCatalog((catalog) => ({ ...catalog, closures })),
  };
}
