// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { AppointmentStatus } from '../domain/appointment';
import { familyOf, type HairLength, type HairProfile, type HairType } from '../domain/hair';
import type { DayPeriod } from '../domain/waitlist';

const NO_BREAK_SPACE = '\u00a0';

export const FAMILY_NAMES = { wavy: 'ondulado', curly: 'cacheado', coily: 'crespo' } as const;

/** Como o cacho se parece, para quem não conhece a escala. */
export const TYPE_DESCRIPTIONS: Readonly<Record<HairType, string>> = {
  '2A': 'onda bem aberta',
  '2B': 'onda em S',
  '2C': 'onda em S fechado',
  '3A': 'cachos largos',
  '3B': 'cachos em mola',
  '3C': 'cachos fechados',
  '4A': 'molinhas miúdas',
  '4B': 'dobras em Z',
  '4C': 'dobras em Z bem miúdas',
};

export const LENGTH_NAMES: Readonly<Record<HairLength, string>> = {
  short: 'curto',
  medium: 'médio',
  long: 'longo',
  extraLong: 'muito longo',
};

/** Até onde o cabelo chega quando a pessoa estica um cacho. */
export const LENGTH_DESCRIPTIONS: Readonly<Record<HairLength, string>> = {
  short: 'até o queixo',
  medium: 'no ombro',
  long: 'no meio das costas',
  extraLong: 'na cintura ou mais',
};

export const PERIOD_NAMES: Readonly<Record<DayPeriod, string>> = {
  morning: 'Manhã',
  afternoon: 'Tarde',
  evening: 'Noite',
};

export const STATUS_NAMES: Readonly<Record<AppointmentStatus, string>> = {
  confirmed: 'Confirmado',
  arrived: 'Chegou',
  inService: 'Em atendimento',
  done: 'Concluído',
  noShow: 'Faltou',
  cancelled: 'Cancelado',
};

/** "cacheado 3B, médio" */
export function describeHair({ type, length }: HairProfile): string {
  return `${FAMILY_NAMES[familyOf(type)]} ${type}, ${LENGTH_NAMES[length]}`;
}

/** 11000 vira "R$ 110". Os centavos só aparecem quando existem. */
export function formatPrice(cents: number): string {
  return `R$${NO_BREAK_SPACE}${formatAmount(cents)}`;
}

/** Só o número, para quando o "R$" tem outro tamanho na tela. */
export function formatAmount(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  });
}

/** 88900000001 vira "(88) 90000-0001". */
export function formatPhone(digits: string): string {
  const areaCode = digits.slice(0, 2);
  const number = digits.slice(2);
  const prefix = number.slice(0, -4);
  if (!prefix) return digits;
  return `(${areaCode}) ${prefix}-${number.slice(-4)}`;
}

/**
 * Põe parênteses e traço enquanto a pessoa digita. Quando ela apaga, não mexe: arrumar o texto nessa
 * hora devolveria o caractere que ela acabou de tirar.
 */
export function formatPhoneAsTyped(typed: string, before: string): string {
  if (typed.length <= before.length) return typed;
  const digits = typed.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return `(${digits}`;
  const number = digits.slice(2);
  const prefixLength = number.length > 8 ? 5 : 4;
  const prefix = number.slice(0, prefixLength);
  const ending = number.slice(prefixLength);
  return `(${digits.slice(0, 2)}) ${prefix}${ending && `-${ending}`}`;
}

/** K7M4XQ vira "K7M 4XQ", mais fácil de ditar. */
export function formatCode(code: string): string {
  return `${code.slice(0, 3)}${NO_BREAK_SPACE}${code.slice(3)}`;
}

const lists = new Intl.ListFormat('pt-BR', { type: 'conjunction' });

/** ["Corte", "Hidratação"] vira "Corte e Hidratação". */
export function joinWords(words: readonly string[]): string {
  return lists.format(words);
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function countOf(amount: number, singular: string, plural: string): string {
  return `${amount} ${amount === 1 ? singular : plural}`;
}
