// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { describe, expect, it } from 'vitest';
import { EVERY_DAY, NINE_TO_SIX, aProfessional, at } from './catalog.fixture';
import { NOW, anAppointment } from './records.fixture';
import { appointmentsOutsideShift } from './shift-conflicts';

const thursday = anAppointment({ startsAt: at(16), endsAt: at(18) });
const outsideOf = (shift: (typeof EVERY_DAY)['thursday']) =>
  appointmentsOutsideShift(
    aProfessional({ week: { ...EVERY_DAY, thursday: shift } }),
    [
      thursday,
      anAppointment({ id: 'past', date: '2026-12-24' }),
      anAppointment({ id: 'gone', status: 'cancelled' }),
      anAppointment({ id: 'other', professionalId: 'bia' }),
    ],
    NOW,
  ).map(({ id }) => id);

describe('mudança de jornada com gente marcada', () => {
  it('não reclama quando todo mundo continua cabendo', () => {
    expect(outsideOf(NINE_TO_SIX)).toEqual([]);
  });

  it('aponta quem ficou depois da nova saída, no novo intervalo ou na nova folga', () => {
    expect(outsideOf({ ...NINE_TO_SIX, endsAt: at(17) })).toEqual(['a1']);
    expect(outsideOf({ ...NINE_TO_SIX, lunch: { startsAt: at(17), endsAt: at(18) } })).toEqual([
      'a1',
    ]);
    expect(outsideOf(null)).toEqual(['a1']);
  });
});
