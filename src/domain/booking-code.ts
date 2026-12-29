// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

/** Sem 0, 1, I, L e O, que se confundem quando alguém dita o código por telefone. */
export const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const CODE_LENGTH = 6;

const CODE_SHAPE = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);

/** Sorteia um código. `random` devolve um número de 0 a 1, sem chegar no 1. */
export function createBookingCode(random: () => number): string {
  return Array.from({ length: CODE_LENGTH }, () =>
    CODE_ALPHABET.charAt(Math.floor(random() * CODE_ALPHABET.length)),
  ).join('');
}

/** Aceita o código como a pessoa digitar: minúsculo, com traço ou com espaço. */
export function normalizeBookingCode(typed: string): string {
  return typed.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function isBookingCode(code: string): boolean {
  return CODE_SHAPE.test(code);
}
