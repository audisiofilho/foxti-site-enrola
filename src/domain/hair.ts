// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

/** A escala de curvatura que os salões usam, do ondulado mais aberto ao crespo mais fechado. */
export const HAIR_TYPES = ['2A', '2B', '2C', '3A', '3B', '3C', '4A', '4B', '4C'] as const;
export type HairType = (typeof HAIR_TYPES)[number];

export type HairFamily = 'wavy' | 'curly' | 'coily';

export const HAIR_LENGTHS = ['short', 'medium', 'long', 'extraLong'] as const;
export type HairLength = (typeof HAIR_LENGTHS)[number];

export interface HairProfile {
  type: HairType;
  length: HairLength;
}

export function familyOf(type: HairType): HairFamily {
  if (type.startsWith('2')) return 'wavy';
  if (type.startsWith('3')) return 'curly';
  return 'coily';
}

/** Posição do tipo na escala: 0 no 2A, 1 no 4C. */
export function curlDegree(type: HairType): number {
  return HAIR_TYPES.indexOf(type) / (HAIR_TYPES.length - 1);
}
