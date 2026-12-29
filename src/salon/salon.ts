// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { BookingRequest } from '../domain/agenda';
import type { Appointment, AppointmentStatus, ClientAppointment } from '../domain/appointment';
import type { BusyPeriod, Slot } from '../domain/availability';
import type { Catalog, Closure, Professional, SalonPolicy, Service } from '../domain/catalog';
import type { Client } from '../domain/client';
import type { SalonRecords, TimeBlock } from '../domain/records';
import type { DateRange, SalonMoment } from '../domain/salon-time';
import type { WaitlistRequest } from '../domain/waitlist-agenda';

/** O balcão de quem marca pelo site. Nunca devolve dado de outra cliente. */
export interface BookingDesk {
  loadBusyPeriods(range: DateRange): Promise<BusyPeriod[]>;
  book(request: BookingRequest): Promise<ClientAppointment>;
  findByCode(code: string): Promise<ClientAppointment>;
  reschedule(code: string, slot: Slot): Promise<ClientAppointment>;
  cancel(code: string): Promise<ClientAppointment>;
  joinWaitlist(request: WaitlistRequest): Promise<void>;
}

/** O balcão da equipe, atrás do login. */
export interface StaffDesk {
  /** Atendimentos e bloqueios do período, com todas as fichas e a lista de espera. */
  loadRecords(range: DateRange): Promise<SalonRecords>;
  book(request: BookingRequest): Promise<Appointment>;
  reschedule(appointmentId: string, slot: Slot): Promise<void>;
  changeStatus(appointmentId: string, next: AppointmentStatus): Promise<void>;
  markReminded(appointmentId: string, isReminded: boolean): Promise<void>;
  addBlock(block: Omit<TimeBlock, 'id'>): Promise<void>;
  removeBlock(blockId: string): Promise<void>;
  markInvited(entryId: string): Promise<void>;
  bookFromWaitlist(entryId: string, slot: Slot): Promise<Appointment>;
  removeFromWaitlist(entryId: string): Promise<void>;
  saveClient(client: Client): Promise<void>;
  saveService(service: Service): Promise<void>;
  saveProfessional(professional: Professional): Promise<void>;
  savePolicy(policy: SalonPolicy): Promise<void>;
  /** Dias em que o salão decidiu não abrir, além de domingo e feriado. */
  saveClosures(closures: readonly Closure[]): Promise<void>;
}

/** Quem pode abrir o painel. */
export interface StaffSession {
  isSignedIn(): Promise<boolean>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
}

/** O que só existe na demonstração. */
export interface DemoControls {
  /** Apaga o que foi mexido e volta aos dados de exemplo. */
  restart(): Promise<void>;
}

/**
 * Tudo que as telas sabem sobre o salão. Existem dois: o de demonstração, que guarda no navegador,
 * e o de verdade, no Supabase. Nenhuma tela sabe qual dos dois está usando.
 */
export interface Salon {
  /** O catálogo que já dá para mostrar antes de qualquer busca. Null no salão de verdade. */
  initialCatalog: Catalog | null;
  now(): SalonMoment;
  loadCatalog(): Promise<Catalog>;
  /** Avisa quando qualquer coisa muda, nesta aba ou em outra. Devolve como parar de ouvir. */
  subscribe(onChange: () => void): () => void;
  booking: BookingDesk;
  staff: StaffDesk;
  session: StaffSession;
  demo?: DemoControls;
}
