// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

export const FULL_TURN = Math.PI * 2;

export function mix(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

/** Mistura por proporção: o meio entre 20 e 80 é 40. É como o olho compara tamanhos. */
export function mixRatio(from: number, to: number, amount: number): number {
  return from * (to / from) ** amount;
}

export function clamp(value: number, smallest: number, largest: number): number {
  return Math.min(Math.max(value, smallest), largest);
}

/** De 0 a 1 sem tranco: começa e termina devagar. */
export function smoothStep(progress: number): number {
  const clamped = clamp(progress, 0, 1);
  return clamped * clamped * (3 - 2 * clamped);
}
