// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { HairLength } from './hair';
import type { Interval } from './interval';
import { weekdayOf, type LocalDate, type Weekday } from './salon-time';

export interface Service {
  id: string;
  name: string;
  summary: string;
  baseMinutes: number;
  extraMinutesByLength: Record<HairLength, number>;
  /** Tempo a mais no 4C, o crespo mais fechado. Os outros tipos ficam na proporção da escala. */
  extraMinutesAtTightestCurl: number;
  basePriceInCents: number;
  extraPriceByLengthInCents: Record<HairLength, number>;
  isActive: boolean;
}

export interface WorkShift extends Interval {
  lunch: Interval | null;
}

/** O salão não abre aos domingos, então a jornada nem tem esse dia para preencher. */
export type WorkingDay = Exclude<Weekday, 'sunday'>;
export type WeekSchedule = Record<WorkingDay, WorkShift | null>;

export interface Professional {
  id: string;
  name: string;
  about: string;
  serviceIds: readonly string[];
  week: WeekSchedule;
  isActive: boolean;
}

/** As regras da casa, em minutos e dias. */
export interface SalonPolicy {
  /** Respiro entre um atendimento e outro, para limpar e receber. */
  bufferMinutes: number;
  /** Antecedência mínima para marcar pelo site. */
  minNoticeMinutes: number;
  /** Até quantos dias à frente a agenda do site fica aberta. */
  maxDaysAhead: number;
  /** Até quanto tempo antes a própria cliente remarca ou cancela. */
  changeDeadlineMinutes: number;
  /** Atraso que o salão espera antes de liberar o horário. */
  lateToleranceMinutes: number;
}

/** Dia em que o salão não abre. */
export interface Closure {
  date: LocalDate;
  reason: string;
}

export interface Catalog {
  services: readonly Service[];
  professionals: readonly Professional[];
  policy: SalonPolicy;
  /** Fechamentos próprios do salão: recesso, feriado da cidade. Os nacionais já vêm da regra. */
  closures: readonly Closure[];
}

export function shiftOn(professional: Professional, date: LocalDate): WorkShift | null {
  const weekday = weekdayOf(date);
  return weekday === 'sunday' ? null : professional.week[weekday];
}

export function findServices(catalog: Catalog, ids: readonly string[]): Service[] {
  return ids.map((id) => {
    const service = catalog.services.find((candidate) => candidate.id === id);
    if (!service) throw new RangeError(`Serviço desconhecido: ${id}`);
    return service;
  });
}

export function findProfessional(catalog: Catalog, id: string): Professional {
  const professional = catalog.professionals.find((candidate) => candidate.id === id);
  if (!professional) throw new RangeError(`Profissional desconhecido: ${id}`);
  return professional;
}

export function activeServices(catalog: Catalog): Service[] {
  return catalog.services.filter((service) => service.isActive);
}

/** Quem está na equipe e faz todos os serviços pedidos. */
export function professionalsWhoDo(
  catalog: Catalog,
  serviceIds: readonly string[],
): Professional[] {
  return catalog.professionals.filter(
    (professional) =>
      professional.isActive && serviceIds.every((id) => professional.serviceIds.includes(id)),
  );
}
