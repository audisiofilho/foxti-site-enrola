// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { MinuteOfDay } from './salon-time';

/** Um pedaço do dia. O começo entra, o fim não: 9h às 10h e 10h às 11h não se cruzam. */
export interface Interval {
  startsAt: MinuteOfDay;
  endsAt: MinuteOfDay;
}

export function durationOf({ startsAt, endsAt }: Interval): number {
  return endsAt - startsAt;
}

export function overlaps(a: Interval, b: Interval): boolean {
  return a.startsAt < b.endsAt && b.startsAt < a.endsAt;
}

export function contains(outer: Interval, inner: Interval): boolean {
  return outer.startsAt <= inner.startsAt && inner.endsAt <= outer.endsAt;
}

export function widen({ startsAt, endsAt }: Interval, minutes: number): Interval {
  return { startsAt: startsAt - minutes, endsAt: endsAt + minutes };
}

/** O que sobra das faixas depois de tirar um pedaço delas. */
export function subtract(intervals: readonly Interval[], hole: Interval): Interval[] {
  return intervals.flatMap((interval) => {
    if (!overlaps(interval, hole)) return [interval];
    const before = { startsAt: interval.startsAt, endsAt: hole.startsAt };
    const after = { startsAt: hole.endsAt, endsAt: interval.endsAt };
    return [before, after].filter((piece) => durationOf(piece) > 0);
  });
}
