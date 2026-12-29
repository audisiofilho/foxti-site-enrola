// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { mix, type CurlShape } from './shapes';

/** Um ponto do fio, com o que o pincel precisa para dar espessura e sombra. */
export interface CurlPoint {
  x: number;
  y: number;
  /** Direção perpendicular ao fio, de tamanho 1. */
  normalX: number;
  normalY: number;
  /** Ângulo da volta, em radianos. Cresce sem parar ao longo do fio. */
  turn: number;
  /** De -1 (atrás) a 1 (na frente). Diz quem passa por cima quando o laço se cruza. */
  depth: number;
  /** Distância percorrida no eixo. */
  distance: number;
  /** De 0 (ponta fechada) a 1 (fio inteiro). */
  fullness: number;
}

export interface TraceOptions {
  length: number;
  scale?: number;
  /** Trecho em que o fio sai reto e vai abrindo a volta. */
  openOver?: number;
  /** Trecho final em que a volta fecha e a mecha afina. */
  closeOver?: number;
  /** Quanto do raio sobra no fim: um gancho por padrão, 0 para voltar a ser linha reta. */
  tipRadius?: number;
  /** Ângulo da volta em que o fio termina. Sem isso, ele começa no alto da volta. */
  endTurn?: number;
}

const FULL_TURN = Math.PI * 2;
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
 * Percorre o fio da raiz à ponta. `shape` pode ser fixa ou mudar ao longo do caminho, recebendo o
 * progresso de 0 a 1.
 */
export function traceCurl(
  shape: CurlShape | ((progress: number) => CurlShape),
  options: TraceOptions,
): CurlPoint[] {
  const {
    length,
    scale = 1,
    openOver = 0,
    closeOver = 0,
    tipRadius = HOOKED_TIP,
    endTurn,
  } = options;
  const shapeAlong = typeof shape === 'function' ? shape : () => shape;
  const points: CurlPoint[] = [];
  const pitchAtRoot = shapeAlong(0).pitch * scale;
  let turn = endTurn === undefined ? 0 : endTurn - (FULL_TURN * length) / pitchAtRoot;
  let distance = 0;

  while (distance < length) {
    const current = shapeAlong(distance / length);
    points.push(locate(current, turn, distance, { length, scale, openOver, closeOver, tipRadius }));
    const steps = stepsPerTurn(current, scale);
    turn += FULL_TURN / steps;
    distance += (current.pitch * scale) / steps;
  }
  return withNormals(points);
}

function locate(
  shape: CurlShape,
  turn: number,
  distance: number,
  { length, scale, openOver, closeOver, tipRadius }: Required<Omit<TraceOptions, 'endTurn'>>,
): CurlPoint {
  const opening = openOver > 0 ? smoothStep(distance / openOver) : 1;
  const fullness = closeOver > 0 ? smoothStep((length - distance) / closeOver) : 1;
  const radius =
    shape.radius * scale * opening * mix(tipRadius, 1, fullness) * variationAt(distance / scale);

  const along = radius * (shape.lean * Math.sin(turn) + shape.meander * Math.sin(2 * turn));
  const across = -radius * foldedCosine(turn, shape.fold);

  // O eixo da mecha também ondula. A volta acompanha a inclinação dele.
  const driftTurn = (FULL_TURN * distance) / (shape.driftWave * scale);
  const drift = shape.drift * scale * opening;
  const slope = ((drift * FULL_TURN) / (shape.driftWave * scale)) * Math.cos(driftTurn);
  const slopeLength = Math.hypot(1, slope);

  return {
    x: distance + (along - across * slope) / slopeLength,
    y: drift * Math.sin(driftTurn) + (along * slope + across) / slopeLength,
    normalX: 0,
    normalY: 1,
    turn,
    depth: Math.sin(turn),
    distance,
    fullness,
  };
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
function stepsPerTurn({ radius, pitch, fold }: CurlShape, scale: number): number {
  const wayAround = Math.max(FULL_TURN * radius * 0.8, pitch) * scale;
  const steps = Math.round(wayAround / SMOOTH_STEP);
  return fold > 0.5 ? clamp(steps, 16, 28) : clamp(steps, 24, 84);
}

export function clamp(value: number, smallest: number, largest: number): number {
  return Math.min(Math.max(value, smallest), largest);
}

function withNormals(points: CurlPoint[]): CurlPoint[] {
  return points.map((point, index) => {
    const before = points[index - 1] ?? point;
    const after = points[index + 1] ?? point;
    const dx = after.x - before.x;
    const dy = after.y - before.y;
    const size = Math.hypot(dx, dy) || 1;
    return { ...point, normalX: -dy / size, normalY: dx / size };
  });
}

export function smoothStep(progress: number): number {
  const clamped = clamp(progress, 0, 1);
  return clamped * clamped * (3 - 2 * clamped);
}
