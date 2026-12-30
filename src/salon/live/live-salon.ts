// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { SalonMoment } from '../../domain/salon-time';
import type { BookingDesk, Salon, StaffDesk } from '../salon';
import type { Database } from './database';

/** O salão de verdade. As regras e os dados estão no banco; daqui só saem perguntas e pedidos. */
export function createLiveSalon(database: Database, now: () => SalonMoment): Salon {
  const listeners = new Set<() => void>();
  let stopWatching: (() => void) | null = null;
  const notify = () => listeners.forEach((listener) => listener());

  /** Pede uma mudança e avisa as telas daqui, sem esperar o aviso do banco dar a volta. */
  const change = async <Result = void>(name: string, args: Readonly<Record<string, unknown>>) => {
    const result = await database.call<Result>(name, args);
    notify();
    return result;
  };

  return {
    initialCatalog: null,
    now,
    loadCatalog: () => database.call('load_catalog'),
    subscribe: (onChange) => {
      stopWatching ??= database.onChange(notify);
      listeners.add(onChange);
      return () => {
        listeners.delete(onChange);
        if (listeners.size > 0) return;
        stopWatching?.();
        stopWatching = null;
      };
    },
    booking: createBookingDesk(database, change),
    staff: createStaffDesk(database, change),
    session: database.session,
  };
}

type Change = Database['call'];

function createBookingDesk(database: Database, change: Change): BookingDesk {
  return {
    loadBusyPeriods: ({ from, to }) =>
      database.call('busy_periods', { from_date: from, to_date: to }),
    book: (request) => change('book_appointment', { request }),
    findByCode: (code) => database.call('find_appointment', { code }),
    reschedule: (code, slot) => change('reschedule_appointment', { code, slot }),
    cancel: (code) => change('cancel_appointment', { code }),
    joinWaitlist: (request) => change('join_waitlist', { request }),
  };
}

function createStaffDesk(database: Database, change: Change): StaffDesk {
  return {
    loadRecords: ({ from, to }) => database.call('load_records', { from_date: from, to_date: to }),
    book: (request) => change('staff_book', { request }),
    reschedule: (id, slot) => change('staff_reschedule', { appointment_id: id, slot }),
    changeStatus: (id, next) => change('change_status', { appointment_id: id, next }),
    markReminded: (id, isReminded) =>
      change('mark_reminded', { appointment_id: id, is_reminded: isReminded }),
    addBlock: (block) => change('add_block', { block }),
    removeBlock: (id) => change('remove_block', { block_id: id }),
    markInvited: (id) => change('mark_invited', { entry_id: id }),
    bookFromWaitlist: (id, slot) => change('book_from_waitlist', { entry_id: id, slot }),
    removeFromWaitlist: (id) => change('remove_from_waitlist', { entry_id: id }),
    saveClient: (client) => change('save_client', { client }),
    saveService: (service) => change('save_service', { service }),
    saveProfessional: (professional) => change('save_professional', { professional }),
    savePolicy: (rules) => change('save_policy', { rules }),
    saveClosures: (days) => change('save_closures', { days }),
  };
}
