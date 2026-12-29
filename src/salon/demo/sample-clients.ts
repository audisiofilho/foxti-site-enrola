// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { Client } from '../../domain/client';
import { HAIR_LENGTHS, HAIR_TYPES, type HairLength, type HairType } from '../../domain/hair';
import type { Draw } from './draw';

type Regular = readonly [name: string, type: HairType, length: HairLength, salonNote?: string];

/** Pessoas inventadas. Os telefones usam uma faixa que não existe. */
const REGULARS: readonly Regular[] = [
  ['Jaqueline Moura', '3B', 'medium', 'Prefere atendimento sem conversa.'],
  ['Antônia Lopes', '2B', 'short'],
  ['Marluce Viana', '4B', 'short', 'Creme sem perfume, por favor.'],
  ['Rayane Sales', '3C', 'long'],
  ['Edilene Barros', '3A', 'medium'],
  ['Camila Façanha', '2C', 'long', 'Fez descoloração em outubro. Ir com calma na cor.'],
  ['Vitória Holanda', '4A', 'medium'],
  ['Socorro Maciel', '2A', 'short'],
  ['Débora Nogueira', '3B', 'extraLong', 'Vem de moto: guardar o capacete na recepção.'],
  ['Keila Pontes', '4C', 'medium'],
  ['Lívia Saraiva', '3A', 'long'],
  ['Francisca Rabelo', '2C', 'medium', 'Traz a neta. Separar o banquinho.'],
  ['Thaís Quirino', '3C', 'medium'],
  ['Natália Uchoa', '3B', 'long'],
  ['Rosângela Pinho', '4B', 'medium', 'Couro cabeludo sensível: água morna.'],
  ['Bruna Cavalcante', '2B', 'long'],
  ['Samara Diógenes', '4C', 'short'],
  ['Ítalo Marques', '3C', 'short'],
  ['Cleonice Farias', '2C', 'short'],
  ['Yasmin Távora', '4A', 'long', 'Em transição desde março. Falta tirar as pontas lisas.'],
  ['Priscila Arruda', '3A', 'extraLong'],
  ['Gislane Teles', '4B', 'long'],
  ['Evandro Lima', '4A', 'short'],
  ['Maiara Brito', '3B', 'short'],
  ['Ivonete Carneiro', '2B', 'medium'],
  ['Larissa Bezerra', '3C', 'extraLong'],
  ['Adriele Peixoto', '4C', 'long', 'Trança sempre com a Dandara.'],
  ['Conceição Braga', '2A', 'medium'],
  ['Raquel Sampaio', '3A', 'short'],
  ['Janaína Veras', '4A', 'medium'],
  ['Wesley Monteiro', '3B', 'short'],
  ['Fátima Gurgel', '2C', 'long'],
  ['Emanuela Rios', '4B', 'medium'],
  ['Luana Castelo', '3B', 'medium'],
  ['Tereza Paiva', '2B', 'short'],
  ['Michele Andrade', '4C', 'extraLong'],
];

/** Quem aparece de vez em quando, para o movimento do mês caber em gente suficiente. */
const FIRST_NAMES = [
  ...['Aline', 'Bianca', 'Cícera', 'Daiane', 'Eliane', 'Fabiana', 'Gabriela', 'Helena', 'Isadora'],
  ...['Joana', 'Karine', 'Lúcia', 'Mirela', 'Nádia', 'Otávio', 'Patrícia', 'Rita', 'Sabrina'],
  ...['Talita', 'Úrsula', 'Valéria', 'Wanessa', 'Zuleide', 'Alana', 'Benedita', 'Clarice'],
  ...['Daniele', 'Elisa', 'Flávia', 'Geovana', 'Hugo', 'Ingrid', 'Juliana', 'Kauã', 'Letícia'],
];
const LAST_NAMES = [
  ...['Alencar', 'Batista', 'Coelho', 'Dantas', 'Esteves', 'Freire', 'Guedes', 'Honorato'],
  ...['Izidoro', 'Jucá', 'Leitão', 'Macedo', 'Neves', 'Oliveira', 'Pessoa', 'Queiroz', 'Ramos'],
];
const OCCASIONAL_CLIENTS = 84;

export const REGULAR_CLIENTS = REGULARS.length;

export function createSampleClients(draw: Draw): Client[] {
  const regulars = REGULARS.map(([name, type, length, salonNote = '']) => ({
    name,
    hair: { type, length },
    salonNote,
  }));
  const occasional = Array.from({ length: OCCASIONAL_CLIENTS }, (_, index) => ({
    name: `${cycle(FIRST_NAMES, index)} ${cycle(LAST_NAMES, index * 3 + 1)}`,
    hair: { type: draw.pick(HAIR_TYPES), length: draw.pick(HAIR_LENGTHS) },
    salonNote: '',
  }));
  return [...regulars, ...occasional].map((person, index) => ({
    ...person,
    id: `exemplo-c${index + 1}`,
    phone: `8890000${String(index + 1).padStart(4, '0')}`,
  }));
}

function cycle(names: readonly string[], index: number): string {
  return names[index % names.length] ?? '';
}
