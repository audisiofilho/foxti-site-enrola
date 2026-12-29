// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { Catalog } from '../../domain/catalog';
import type { SalonRecords } from '../../domain/records';
import {
  addMinutes,
  minutesBetween,
  type LocalDate,
  type SalonMoment,
} from '../../domain/salon-time';
import { openingMoment } from './demo-clock';
import { sampleCatalog } from './sample-catalog';
import { settleUntil } from './sample-day';
import { createSampleRecords, isFromVisitor, type VisitorRecords } from './sample-salon';

/** Muda quando o formato guardado muda, para o navegador não ler dado de uma versão antiga. */
const FORMAT_VERSION = 1;

export interface DemoState {
  version: number;
  /** O dia para o qual o exemplo foi montado. */
  day: LocalDate;
  /** Quanto o relógio da demonstração anda na frente do relógio de verdade. */
  clockShiftMinutes: number;
  catalog: Catalog;
  records: SalonRecords;
}

export function createDemoState(realNow: SalonMoment, visitor?: VisitorRecords): DemoState {
  const now = openingMoment(realNow, sampleCatalog.closures);
  return {
    version: FORMAT_VERSION,
    day: now.date,
    clockShiftMinutes: minutesBetween(realNow, now),
    catalog: sampleCatalog,
    records: createSampleRecords(sampleCatalog, now, visitor),
  };
}

/**
 * O estado para começar a visita. No mesmo dia, continua de onde parou. Em outro dia, monta um
 * exemplo novo em volta do que a pessoa já tinha marcado.
 */
export function resumeDemoState(saved: DemoState | null, realNow: SalonMoment): DemoState {
  if (saved?.version !== FORMAT_VERSION) return createDemoState(realNow);

  const now = demoNow(saved, realNow);
  if (now.date !== saved.day || now.minute >= closingMinute(saved.catalog)) {
    return createDemoState(realNow, visitorRecordsOf(saved.records));
  }
  const { appointments } = saved.records;
  const sample = settleUntil(
    appointments.filter((item) => !isFromVisitor(item)),
    now,
  );
  const own = appointments.filter(isFromVisitor);
  return { ...saved, records: { ...saved.records, appointments: [...sample, ...own] } };
}

export function demoNow(
  { clockShiftMinutes }: Pick<DemoState, 'clockShiftMinutes'>,
  realNow: SalonMoment,
): SalonMoment {
  return addMinutes(realNow, clockShiftMinutes);
}

function visitorRecordsOf({ clients, appointments, waitlist }: SalonRecords): VisitorRecords {
  const own = {
    appointments: appointments.filter(isFromVisitor),
    waitlist: waitlist.filter(isFromVisitor),
  };
  return { ...own, clients: clients.filter(isFromVisitor) };
}

function closingMinute({ professionals }: Catalog): number {
  const shifts = professionals.flatMap(({ week }) => Object.values(week));
  return Math.max(...shifts.map((shift) => shift?.endsAt ?? 0));
}
