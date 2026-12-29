// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState } from 'react';
import { isSlotFree, type Slot, type SlotSearch } from '../../domain/availability';
import { findServices, professionalsWhoDo, type Catalog, type Service } from '../../domain/catalog';
import { contactProblems, type Contact } from '../../domain/client';
import type { HairProfile } from '../../domain/hair';
import { quoteServices, type Quote } from '../../domain/quote';
import { useCatalog } from '../../react/salon-context';
import { useSlotSearch } from '../../scheduling/use-slot-search';
import { useHairChoice } from '../hair-choice';

export const BOOKING_STEPS = ['hair', 'services', 'professional', 'time', 'contact'] as const;
export type BookingStep = (typeof BOOKING_STEPS)[number];

interface Draft {
  serviceIds: readonly string[];
  professionalId: string | null;
  slot: Slot | null;
  contact: Contact;
  note: string;
}

export interface Booking extends Draft {
  hair: HairProfile;
  services: readonly Service[];
  quote: Quote;
  search: SlotSearch | null;
  /** Passos que ainda faltam, na ordem da página. */
  missing: readonly BookingStep[];
}

export interface BookingDraft {
  booking: Booking;
  change: (changes: Partial<Draft>) => void;
}

/** O que a pessoa já escolheu, com a conta feita e só o que continua valendo. */
export function useBookingDraft(): BookingDraft {
  const catalog = useCatalog();
  const { hair, isChosen } = useHairChoice();
  const [draft, setDraft] = useState<Draft>(() => draftFromAddress(catalog));

  const services = findServices(catalog, draft.serviceIds);
  const quote = quoteServices(services, hair);
  const professionalId = stillAble(draft.professionalId, catalog, draft.serviceIds);
  const search = useSlotSearch({
    serviceIds: draft.serviceIds,
    durationMinutes: quote.minutes,
    professionalId,
  });
  // Mudou o cabelo ou o serviço e o atendimento cresceu? O horário antigo pode não caber mais.
  const slot = draft.slot && search && isSlotFree(draft.slot, search) ? draft.slot : null;

  const isDone: Record<BookingStep, boolean> = {
    hair: isChosen,
    services: services.length > 0,
    professional: services.length > 0,
    time: slot !== null,
    contact: contactProblems(draft.contact).length === 0,
  };

  return {
    booking: {
      ...draft,
      hair,
      services,
      quote,
      professionalId,
      search,
      slot,
      missing: BOOKING_STEPS.filter((step) => !isDone[step]),
    },
    change: (changes) => setDraft((current) => ({ ...current, ...changes })),
  };
}

/** Quem vem da página inicial já chega com o serviço ou a pessoa que tocou. */
function draftFromAddress({ services, professionals }: Catalog): Draft {
  const address = new URLSearchParams(window.location.search);
  const asked = address.get('servicos')?.split(',') ?? [];
  const wanted = address.get('com');
  return {
    serviceIds: services
      .filter(({ id, isActive }) => isActive && asked.includes(id))
      .map(({ id }) => id),
    professionalId: professionals.find(({ id, isActive }) => isActive && id === wanted)?.id ?? null,
    slot: null,
    contact: { name: '', phone: '' },
    note: '',
  };
}

function stillAble(
  professionalId: string | null,
  catalog: Catalog,
  serviceIds: readonly string[],
): string | null {
  const able = professionalsWhoDo(catalog, serviceIds);
  return able.some(({ id }) => id === professionalId) ? professionalId : null;
}
