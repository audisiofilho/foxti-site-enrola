// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { Point } from './guide';
import { FULL_TURN, clamp, mix, smoothStep } from './math';
import type { CurlShape } from './shapes';

export interface TraceOptions {
  length: number;
  /** Trecho em que o fio sai reto e vai abrindo a volta. */
  openOver?: number;
  /** Trecho final em que a volta fecha. */
  closeOver?: number;
  /** Quanto do raio sobra no fim: um gancho por padrão, 0 para voltar a ser linha reta. */
  tipRadius?: number;
}

/** Um fio solto nunca termina reto. */
const HOOKED_TIP = 0.42;
/** Fio de cabelo não é mola de aço: o raio varia um pouco ao longo dele. */
const NATURAL_VARIATION = [
  { amount: 0.07, wave: 173, offset: 1.3 },
  { amount: 0.04, wave: 61, offset: 0 },
];
/** Distância entre dois pontos do traço, em pixels. Abaixo disso o olho não vê o canto. */
const SMOOTH_STEP = 7;

/**
 * Desenha um fio deitado, da raiz à ponta. `shape` pode ser fixa ou mudar ao longo do caminho,
 * recebendo o progresso de 0 a 1.
 */
export function traceCurl(
  shape: CurlShape | ((progress: number) => CurlShape),
  { length, openOver = 0, closeOver = 0, tipRadius = HOOKED_TIP }: TraceOptions,
): Point[] {
  const shapeAlong = typeof shape === 'function' ? shape : () => shape;
  const points: Point[] = [];
  let turn = 0;
  let distance = 0;

  while (distance < length) {
    const current = shapeAlong(distance / length);
    const opening = openOver > 0 ? smoothStep(distance / openOver) : 1;
    const closing = closeOver > 0 ? smoothStep((length - distance) / closeOver) : 1;
    const radius = current.radius * opening * mix(tipRadius, 1, closing) * variationAt(distance);
    points.push({
      x: distance + radius * (current.lean * Math.sin(turn) + current.meander * Math.sin(2 * turn)),
      y: -radius * foldedCosine(turn, current.fold),
    });
    const steps = stepsPerTurn(current);
    turn += FULL_TURN / steps;
    distance += current.pitch / steps;
  }
  return points;
}

/** Do cosseno à onda triangular, sem quina seca no caminho. */
function foldedCosine(turn: number, fold: number): number {
  if (fold < 0.001) return Math.cos(turn);
  const sharpness = fold * 0.992;
  return Math.asin(sharpness * Math.cos(turn)) / Math.asin(sharpness);
}

function variationAt(distance: number): number {
  return NATURAL_VARIATION.reduce(
    (total, { amount, wave, offset }) => total + amount * Math.sin(distance / wave + offset),
    1,
  );
}

/** Volta grande precisa de mais pontos para parecer curva. */
function stepsPerTurn({ radius, pitch }: CurlShape): number {
  const wayAround = Math.max(FULL_TURN * radius * 0.8, pitch);
  return clamp(Math.round(wayAround / SMOOTH_STEP), 16, 84);
}
