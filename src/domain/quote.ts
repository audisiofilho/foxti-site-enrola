// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { Service } from './catalog';
import { curlDegree, type HairProfile } from './hair';

/** A agenda anda de 15 em 15 minutos. */
export const SLOT_MINUTES = 15;

export interface Quote {
  minutes: number;
  priceInCents: number;
}

export function roundUpToSlot(minutes: number): number {
  return Math.ceil(minutes / SLOT_MINUTES) * SLOT_MINUTES;
}

/**
 * Tempo e preço de um serviço naquele cabelo.
 * O tipo muda só o tempo; o comprimento muda os dois, porque gasta mais produto.
 */
export function quoteService(service: Service, hair: HairProfile): Quote {
  const extraByType = service.extraMinutesAtTightestCurl * curlDegree(hair.type);
  const minutes = service.baseMinutes + service.extraMinutesByLength[hair.length] + extraByType;
  return {
    minutes: roundUpToSlot(minutes),
    priceInCents: service.basePriceInCents + service.extraPriceByLengthInCents[hair.length],
  };
}

/** Soma o que a tela mostra em cada serviço, já arredondado, para a conta bater com a lista. */
export function quoteServices(services: readonly Service[], hair: HairProfile): Quote {
  return services
    .map((service) => quoteService(service, hair))
    .reduce(
      (total, quote) => ({
        minutes: total.minutes + quote.minutes,
        priceInCents: total.priceInCents + quote.priceInCents,
      }),
      { minutes: 0, priceInCents: 0 },
    );
}
