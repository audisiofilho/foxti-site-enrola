// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { describe, expect, it } from 'vitest';
import { EVERY_DAY } from '../domain/catalog.fixture';
import {
  describeWeek,
  formatDay,
  formatDuration,
  formatShortDay,
  formatSpan,
  formatTime,
} from './when';
import {
  countOf,
  describeHair,
  formatCode,
  formatPhone,
  formatPhoneAsTyped,
  formatPrice,
  joinWords,
} from './words';

describe('datas e horas como a gente fala', () => {
  it('escreve a hora sem zero sobrando', () => {
    expect(formatTime(870)).toBe('14h30');
    expect(formatTime(540)).toBe('9h');
    expect(formatTime(545)).toBe('9h05');
  });

  it('separa duração curta de duração em horas', () => {
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(60)).toBe('1h');
    expect(formatDuration(105)).toBe('1h45');
  });

  it('escreve o dia por extenso e abreviado', () => {
    expect(formatDay('2026-12-31')).toBe('quinta, 31 de dezembro');
    expect(formatDay('2027-01-01')).toBe('sexta, 1º de janeiro');
    expect(formatShortDay('2027-01-02')).toBe('sáb, 02/01');
    expect(formatSpan({ startsAt: 540, endsAt: 1080 })).toBe('das 9h às 18h');
  });
});

describe('dias de trabalho', () => {
  it('junta dias seguidos e separa a folga do meio', () => {
    expect(describeWeek(EVERY_DAY)).toBe('segunda a sábado');
    expect(describeWeek({ ...EVERY_DAY, thursday: null })).toBe('segunda a quarta, sexta e sábado');
    expect(describeWeek({ ...EVERY_DAY, tuesday: null, saturday: null })).toBe(
      'segunda e quarta a sexta',
    );
  });
});

describe('palavras do salão', () => {
  it('descreve o cabelo e o dinheiro', () => {
    expect(describeHair({ type: '4B', length: 'extraLong' })).toBe('crespo 4B, muito longo');
    expect(formatPrice(11000)).toBe('R$\u00a0110');
    expect(formatPrice(123450)).toBe('R$\u00a01.234,50');
  });

  it('formata telefone de 10 e de 11 dígitos', () => {
    expect(formatPhone('88900000001')).toBe('(88) 90000-0001');
    expect(formatPhone('8830000001')).toBe('(88) 3000-0001');
  });

  it('formata o telefone enquanto a pessoa digita e não briga quando ela apaga', () => {
    const type = (text: string) =>
      Array.from(text).reduce((shown, key) => formatPhoneAsTyped(shown + key, shown), '');
    expect(type('88')).toBe('(88');
    expect(type('8890')).toBe('(88) 90');
    expect(type('8830000001')).toBe('(88) 3000-0001');
    expect(type('88900000001')).toBe('(88) 90000-0001');
    expect(type('889000000019')).toBe('(88) 90000-0001');
    expect(formatPhoneAsTyped('(88) ', '(88) 9')).toBe('(88) ');
  });

  it('junta nomes e acerta o plural', () => {
    expect(joinWords(['Corte', 'Hidratação', 'Finalização'])).toBe(
      'Corte, Hidratação e Finalização',
    );
    expect(countOf(1, 'pessoa', 'pessoas')).toBe('1 pessoa');
    expect(countOf(3, 'pessoa', 'pessoas')).toBe('3 pessoas');
    expect(formatCode('K7M4XQ')).toBe('K7M\u00a04XQ');
  });
});
