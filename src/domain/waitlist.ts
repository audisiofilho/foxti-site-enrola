// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { HairProfile } from './hair';
import type { Interval } from './interval';
import type { LocalDate, MinuteOfDay, SalonMoment } from './salon-time';

export const DAY_PERIODS = ['morning', 'afternoon', 'evening'] as const;
export type DayPeriod = (typeof DAY_PERIODS)[number];

/** Em que parte do dia o atendimento começa. */
const PERIOD_HOURS: Readonly<Record<DayPeriod, Interval>> = {
  morning: { startsAt: 0, endsAt: 12 * 60 },
  afternoon: { startsAt: 12 * 60, endsAt: 18 * 60 },
  evening: { startsAt: 18 * 60, endsAt: 24 * 60 },
};

export interface WaitlistEntry {
  id: string;
  clientId: string;
  hair: HairProfile;
  serviceIds: readonly string[];
  /** Null quando qualquer pessoa da equipe serve. */
  professionalId: string | null;
  dates: readonly LocalDate[];
  periods: readonly DayPeriod[];
  createdAt: SalonMoment;
  /** Quando o salão mandou a última chamada para um encaixe. */
  invitedAt: SalonMoment | null;
}

export function periodOf(startsAt: MinuteOfDay): DayPeriod {
  const period = DAY_PERIODS.find((name) => startsAt < PERIOD_HOURS[name].endsAt);
  return period ?? 'evening';
}
