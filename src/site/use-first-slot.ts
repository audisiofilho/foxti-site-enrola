// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useMemo } from 'react';
import { findFirstSlot, type Slot } from '../domain/availability';
import { professionalsWhoDo } from '../domain/catalog';
import { addDays } from '../domain/salon-time';
import { useCatalog, useNow, useSalonData } from '../react/salon-context';

/** O primeiro horário em que um atendimento desse tamanho cabe. Undefined enquanto procura. */
export function useFirstSlot(
  serviceIds: readonly string[],
  durationMinutes: number,
): Slot | null | undefined {
  const { professionals, closures, policy, services } = useCatalog();
  const now = useNow();
  const today = now?.date;
  const busy = useSalonData(
    ({ booking }) =>
      today
        ? booking.loadBusyPeriods({ from: today, to: addDays(today, policy.maxDaysAhead) })
        : Promise.resolve([]),
    [today, policy.maxDaysAhead],
  );

  return useMemo(() => {
    if (!now || busy.status !== 'ready') return undefined;
    return findFirstSlot({
      professionals: professionalsWhoDo({ professionals, closures, policy, services }, serviceIds),
      busy: busy.data,
      closures,
      rules: policy,
      durationMinutes,
      now,
    });
  }, [now, busy, professionals, closures, policy, services, serviceIds, durationMinutes]);
}
