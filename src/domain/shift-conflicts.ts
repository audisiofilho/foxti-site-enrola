// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { byStart, holdsTime, minutesUntilStart, type Appointment } from './appointment';
import { shiftOn, type Professional } from './catalog';
import { contains, overlaps } from './interval';
import type { SalonMoment } from './salon-time';

/** Atendimentos futuros que a jornada nova deixaria do lado de fora. Alguém precisa remarcar. */
export function appointmentsOutsideShift(
  professional: Professional,
  appointments: readonly Appointment[],
  now: SalonMoment,
): Appointment[] {
  return appointments
    .filter((item) => {
      const isAhead = item.professionalId === professional.id && minutesUntilStart(item, now) > 0;
      if (!isAhead || !holdsTime(item)) return false;
      const shift = shiftOn(professional, item.date);
      const fits = shift && contains(shift, item) && !(shift.lunch && overlaps(shift.lunch, item));
      return !fits;
    })
    .toSorted(byStart);
}
