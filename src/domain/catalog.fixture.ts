// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type {
  Catalog,
  Professional,
  SalonPolicy,
  Service,
  WeekSchedule,
  WorkShift,
} from './catalog';

/** Hora cheia ou quebrada em minutos do dia: at(14, 30) é 870. */
export const at = (hour: number, minute = 0) => hour * 60 + minute;

export const NINE_TO_SIX: WorkShift = {
  startsAt: at(9),
  endsAt: at(18),
  lunch: { startsAt: at(12), endsAt: at(13) },
};

export const EVERY_DAY: WeekSchedule = {
  monday: NINE_TO_SIX,
  tuesday: NINE_TO_SIX,
  wednesday: NINE_TO_SIX,
  thursday: NINE_TO_SIX,
  friday: NINE_TO_SIX,
  saturday: NINE_TO_SIX,
};

export const POLICY: SalonPolicy = {
  bufferMinutes: 15,
  minNoticeMinutes: 120,
  maxDaysAhead: 45,
  changeDeadlineMinutes: 12 * 60,
  lateToleranceMinutes: 15,
};

export const aService = (changes: Partial<Service> = {}): Service => ({
  id: 'cut',
  name: 'Corte',
  summary: 'Corte a seco',
  baseMinutes: 60,
  extraMinutesByLength: { short: 0, medium: 15, long: 30, extraLong: 45 },
  extraMinutesAtTightestCurl: 40,
  basePriceInCents: 9000,
  extraPriceByLengthInCents: { short: 0, medium: 2000, long: 4000, extraLong: 6000 },
  isActive: true,
  ...changes,
});

export const aProfessional = (changes: Partial<Professional> = {}): Professional => ({
  id: 'ana',
  name: 'Ana',
  about: '',
  hair: { type: '3A', length: 'long' },
  serviceIds: ['cut', 'mask'],
  week: EVERY_DAY,
  isActive: true,
  ...changes,
});

export const aCatalog = (changes: Partial<Catalog> = {}): Catalog => ({
  services: [aService(), aService({ id: 'mask', name: 'Hidratação', baseMinutes: 30 })],
  professionals: [aProfessional(), aProfessional({ id: 'bia', name: 'Bia', serviceIds: ['cut'] })],
  policy: POLICY,
  closures: [],
  ...changes,
});
