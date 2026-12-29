// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { Catalog, Professional, Service, WorkShift } from '../../domain/catalog';
import type { HairLength } from '../../domain/hair';
import type { MinuteOfDay } from '../../domain/salon-time';

const REAL_IN_CENTS = 100;

type Steps = readonly [medium: number, long: number, extraLong: number];

const byLength = ([medium, long, extraLong]: Steps, unit = 1): Record<HairLength, number> => ({
  short: 0,
  medium: medium * unit,
  long: long * unit,
  extraLong: extraLong * unit,
});

interface ServiceSheet {
  id: string;
  name: string;
  summary: string;
  minutes: number;
  minutesByLength: Steps;
  minutesAtTightestCurl: number;
  price: number;
  priceByLength: Steps;
}

const service = (sheet: ServiceSheet): Service => ({
  id: sheet.id,
  name: sheet.name,
  summary: sheet.summary,
  baseMinutes: sheet.minutes,
  extraMinutesByLength: byLength(sheet.minutesByLength),
  extraMinutesAtTightestCurl: sheet.minutesAtTightestCurl,
  basePriceInCents: sheet.price * REAL_IN_CENTS,
  extraPriceByLengthInCents: byLength(sheet.priceByLength, REAL_IN_CENTS),
  isActive: true,
});

/** O serviço que a primeira tela usa para mostrar tempo e preço. */
export const SHOWCASE_SERVICE_ID = 'corte';

const services: Service[] = [
  service({
    id: SHOWCASE_SERVICE_ID,
    name: 'Corte com finalização',
    summary: 'Corte a seco, cacho por cacho. Depois lava, define e seca.',
    minutes: 60,
    minutesByLength: [10, 25, 40],
    minutesAtTightestCurl: 45,
    price: 90,
    priceByLength: [20, 40, 60],
  }),
  service({
    id: 'finalizacao',
    name: 'Finalização',
    summary: 'Lava, define e seca do jeito que você usa no dia a dia.',
    minutes: 45,
    minutesByLength: [10, 20, 35],
    minutesAtTightestCurl: 35,
    price: 60,
    priceByLength: [10, 25, 40],
  }),
  service({
    id: 'hidratacao',
    name: 'Hidratação',
    summary: 'Máscara com touca térmica, para devolver água ao fio.',
    minutes: 30,
    minutesByLength: [5, 10, 20],
    minutesAtTightestCurl: 15,
    price: 55,
    priceByLength: [10, 20, 35],
  }),
  service({
    id: 'reconstrucao',
    name: 'Reconstrução',
    summary: 'Repõe massa em cabelo que passou por química ou descoloração.',
    minutes: 45,
    minutesByLength: [10, 15, 25],
    minutesAtTightestCurl: 15,
    price: 85,
    priceByLength: [15, 30, 45],
  }),
  service({
    id: 'raiz',
    name: 'Cor na raiz',
    summary: 'Cobre a raiz que cresceu e iguala o tom.',
    minutes: 75,
    minutesByLength: [10, 20, 30],
    minutesAtTightestCurl: 20,
    price: 110,
    priceByLength: [10, 20, 30],
  }),
  service({
    id: 'luzes',
    name: 'Luzes',
    summary: 'Fios claros abertos à mão, sem perder a curvatura.',
    minutes: 150,
    minutesByLength: [20, 45, 60],
    minutesAtTightestCurl: 30,
    price: 260,
    priceByLength: [60, 120, 180],
  }),
  service({
    id: 'transicao',
    name: 'Corte de transição',
    summary: 'Tira a parte com química e dá forma ao seu cabelo natural.',
    minutes: 60,
    minutesByLength: [15, 25, 30],
    minutesAtTightestCurl: 30,
    price: 100,
    priceByLength: [20, 30, 40],
  }),
  service({
    id: 'tranca',
    name: 'Trança nagô',
    summary: 'Trança rente à cabeça, com o desenho que você escolher.',
    minutes: 90,
    minutesByLength: [20, 40, 60],
    minutesAtTightestCurl: 0,
    price: 120,
    priceByLength: [20, 40, 60],
  }),
  service({
    id: 'penteado',
    name: 'Penteado',
    summary: 'Para festa, formatura e casamento, solto ou preso.',
    minutes: 60,
    minutesByLength: [10, 20, 30],
    minutesAtTightestCurl: 20,
    price: 110,
    priceByLength: [10, 20, 30],
  }),
  service({
    id: 'franja',
    name: 'Acerto de franja',
    summary: 'Só a frente, entre um corte e outro.',
    minutes: 15,
    minutesByLength: [0, 0, 0],
    minutesAtTightestCurl: 10,
    price: 30,
    priceByLength: [0, 0, 0],
  }),
];

const at = (hour: number, minute = 0): MinuteOfDay => hour * 60 + minute;

const shift = (
  startsAt: number,
  endsAt: number,
  breakFrom?: number,
  breakTo?: number,
): WorkShift => ({
  startsAt,
  endsAt,
  lunch:
    breakFrom === undefined || breakTo === undefined
      ? null
      : { startsAt: breakFrom, endsAt: breakTo },
});

const luziaDay = shift(at(9), at(18), at(12), at(13));
const dandaraDay = shift(at(9), at(18), at(13), at(14));
const iaraDay = shift(at(12), at(20), at(16), at(16, 30));
const caiqueDay = shift(at(10), at(19), at(14), at(15));
const longSaturday = shift(at(8), at(16), at(12), at(13));

const professionals: Professional[] = [
  {
    id: 'luzia',
    name: 'Luzia',
    about: 'Abriu o salão. Corta a seco e cuida da cor.',
    hair: { type: '3A', length: 'long' },
    serviceIds: ['corte', 'finalizacao', 'transicao', 'raiz', 'luzes', 'franja'],
    week: {
      monday: null,
      tuesday: luziaDay,
      wednesday: luziaDay,
      thursday: luziaDay,
      friday: luziaDay,
      saturday: shift(at(8), at(14)),
    },
    isActive: true,
  },
  {
    id: 'dandara',
    name: 'Dandara',
    about: 'Trança, penteado e corte. Conhece crespo por dentro e por fora.',
    hair: { type: '4C', length: 'long' },
    serviceIds: ['corte', 'finalizacao', 'hidratacao', 'transicao', 'tranca', 'penteado'],
    week: {
      monday: dandaraDay,
      tuesday: dandaraDay,
      wednesday: dandaraDay,
      thursday: null,
      friday: dandaraDay,
      saturday: longSaturday,
    },
    isActive: true,
  },
  {
    id: 'iara',
    name: 'Iara',
    about: 'Tratamento e cor. Fica até mais tarde, para quem sai do trabalho.',
    hair: { type: '2B', length: 'long' },
    serviceIds: ['finalizacao', 'hidratacao', 'reconstrucao', 'raiz', 'luzes', 'penteado'],
    week: {
      monday: iaraDay,
      tuesday: iaraDay,
      wednesday: iaraDay,
      thursday: iaraDay,
      friday: iaraDay,
      saturday: null,
    },
    isActive: true,
  },
  {
    id: 'caique',
    name: 'Caíque',
    about: 'Corte, franja e transição. Explica como cuidar em casa.',
    hair: { type: '3C', length: 'short' },
    serviceIds: ['corte', 'finalizacao', 'hidratacao', 'reconstrucao', 'transicao', 'franja'],
    week: {
      monday: caiqueDay,
      tuesday: null,
      wednesday: caiqueDay,
      thursday: caiqueDay,
      friday: caiqueDay,
      saturday: longSaturday,
    },
    isActive: true,
  },
];

export const sampleCatalog: Catalog = {
  services,
  professionals,
  policy: {
    bufferMinutes: 15,
    minNoticeMinutes: 2 * 60,
    maxDaysAhead: 45,
    changeDeadlineMinutes: 12 * 60,
    lateToleranceMinutes: 15,
  },
  closures: [],
};
