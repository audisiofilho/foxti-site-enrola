// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useMemo } from 'react';
import {
  findFirstSlot,
  withoutOwn,
  type BusyPeriod,
  type Slot,
  type SlotRules,
  type SlotSearch,
} from '../domain/availability';
import { professionalsWhoDo } from '../domain/catalog';
import { addDays } from '../domain/salon-time';
import { useCatalog, useNow, useSalonData } from '../react/salon-context';

export interface SlotQuery {
  serviceIds: readonly string[];
  durationMinutes: number;
  /** Null para "quem estiver livre primeiro". */
  professionalId: string | null;
  /** O atendimento que está sendo remarcado, para ele não ocupar o próprio lugar. */
  moving?: Omit<BusyPeriod, 'kind'> | undefined;
  /** As regras do site, a não ser que a recepção esteja marcando. */
  rules?: SlotRules | undefined;
}

/** Junta equipe, agenda e relógio em uma busca pronta para perguntar. Null enquanto carrega. */
export function useSlotSearch(query: SlotQuery): SlotSearch | null {
  const { serviceIds, durationMinutes, professionalId, moving } = query;
  const catalog = useCatalog();
  const rules = query.rules ?? catalog.policy;
  const now = useNow();
  const today = now?.date;
  const busy = useSalonData(
    ({ booking }) =>
      today
        ? booking.loadBusyPeriods({ from: today, to: addDays(today, rules.maxDaysAhead) })
        : Promise.resolve(null),
    [today, rules.maxDaysAhead],
  );

  return useMemo(() => {
    if (!now || busy.status !== 'ready' || !busy.data) return null;
    const able = professionalsWhoDo(catalog, serviceIds);
    return {
      professionals: professionalId ? able.filter(({ id }) => id === professionalId) : able,
      busy: moving ? withoutOwn(busy.data, moving) : busy.data,
      closures: catalog.closures,
      rules,
      durationMinutes,
      now,
    };
  }, [now, busy, catalog, serviceIds, professionalId, moving, rules, durationMinutes]);
}

/** O primeiro horário em que o atendimento cabe. Undefined enquanto procura, null se não existe. */
export function useFirstSlot(query: SlotQuery): Slot | null | undefined {
  const search = useSlotSearch(query);
  return useMemo(() => (search ? findFirstSlot(search) : undefined), [search]);
}
