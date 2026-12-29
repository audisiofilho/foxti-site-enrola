// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { mix, type CurlShape } from './shapes';
import { clamp, type CurlPoint } from './trace';

type Rgb = readonly [red: number, green: number, blue: number];

const DEEP_BROWN: Rgb = [33, 16, 10];
const BROWN: Rgb = [91, 42, 23];
const WARM_BROWN: Rgb = [160, 86, 44];
const SHINE = '#ffd9a6';

const FULL_TURN = Math.PI * 2;
/** Onde a luz bate em cada volta, em radianos. */
const LIGHT_ON_LOOP = 0.78;
const LIGHT_ON_WAVE = 0.95;
/** Metade da mecha que recebe brilho, medida a partir da linha da luz. */
const SHINE_REACH = 0.42;
/** A partir daqui o fio está claramente na frente do outro. */
const FRONT_DEPTH = 0.42;
const LIGHT_LINE = -0.25;

/** Um fio da mecha: onde corre, de que cor é e quanto se solta. */
interface Hair {
  side: number;
  phase: number;
  frequency: number;
  weight: number;
  drift: number;
  tone: Rgb;
}

export interface StrandStyle {
  scale: number;
  /** Cor do fundo, usada no recorte que separa o fio da frente do fio de trás. */
  ground: string;
  hairs: readonly Hair[];
}

/** Sorteia os fios uma vez só. O mesmo número de fios dá sempre a mesma mecha. */
export function createHairs(count: number): Hair[] {
  return Array.from({ length: count }, (_, index) => {
    const side = (index / (count - 1)) * 2 - 1;
    const glow = Math.exp(-((side - LIGHT_LINE) ** 2) / 0.22);
    const drift = noise(index + 3);
    const base = blend(DEEP_BROWN, BROWN, Math.min(1, 0.25 + drift * 0.55 + glow * 0.4));
    return {
      side,
      drift,
      phase: noise(index) * FULL_TURN,
      frequency: 0.5 + noise(index + 9),
      weight: 0.8 + noise(index + 21) * 0.7,
      tone: blend(base, WARM_BROWN, glow * 0.55 * (0.4 + drift * 0.9)),
    };
  });
}

/** Pinta a mecha inteira, de trás para a frente. */
export function paintStrand(
  context: CanvasRenderingContext2D,
  points: readonly CurlPoint[],
  shape: CurlShape,
  { scale, ground, hairs }: StrandStyle,
): void {
  const spread = shape.spread * scale;
  const hairWidth = ((spread * 2) / hairs.length) * 1.35;
  const hasLoops = shape.lean * shape.radius > (shape.pitch / FULL_TURN) * 0.9 && shape.fold < 0.6;

  context.lineJoin = 'round';
  context.lineCap = 'round';
  if (hasLoops) {
    paintHairs(0.6, ({ depth }) => depth < -0.35);
    paintHairs(0.72, ({ depth }) => depth > -0.45 && depth < 0.12);
    paintGaps();
    paintHairs(0.86, ({ depth }) => depth > -0.12 && depth < 0.4);
    paintHairs(1, ({ depth }) => depth > 0.3);
  } else {
    paintHairs(1, () => true);
  }
  paintShine();

  function paintHairs(brightness: number, isVisible: (point: CurlPoint) => boolean): void {
    for (const hair of hairs) {
      context.lineWidth = hairWidth * hair.weight;
      context.strokeStyle = toCss(hair.tone, brightness);
      strokeHair(hair, isVisible);
    }
  }

  /** O respiro em volta do fio da frente: é ele que faz o olho ver um laço, e não um borrão. */
  function paintGaps(): void {
    const margin = clamp(shape.pitch * 0.09, 3, 8) * scale;
    context.lineCap = 'butt';
    context.strokeStyle = ground;
    for (const crest of frontCrests(points)) {
      const { fullness } = crest[Math.floor(crest.length / 2)] ?? { fullness: 1 };
      context.lineWidth = (spread * 1.9 + hairWidth + margin) * mix(0.35, 1, fullness);
      context.beginPath();
      for (const { x, y } of crest) context.lineTo(x, y);
      context.stroke();
    }
    context.lineCap = 'round';
  }

  function paintShine(): void {
    const light = hasLoops ? LIGHT_ON_LOOP : LIGHT_ON_WAVE;
    context.strokeStyle = SHINE;
    for (const hair of hairs) {
      const closeness = 1 - Math.abs(hair.side - LIGHT_LINE) / SHINE_REACH;
      if (closeness <= 0) continue;
      const center = light + (hair.drift - 0.5) * 0.25;
      const reach = 0.55 * closeness + 0.08;
      context.globalAlpha = 0.35 + 0.5 * closeness;
      context.lineWidth = Math.max(0.6, hairWidth * 0.55 * hair.weight);
      strokeHair(hair, ({ turn }) => Math.abs((turn % FULL_TURN) - center) < reach);
    }
    context.globalAlpha = 1;
  }

  function strokeHair(hair: Hair, isVisible: (point: CurlPoint) => boolean): void {
    context.beginPath();
    let isDrawing = false;
    for (const [index, point] of points.entries()) {
      const next = points[index + 1];
      if (!next) break;
      const isPartOfStroke = isVisible(point) || isVisible(next);
      if (isPartOfStroke && !isDrawing) moveTo(hair, point);
      if (isPartOfStroke) lineTo(hair, next);
      isDrawing = isPartOfStroke;
    }
    context.stroke();
  }

  function moveTo(hair: Hair, point: CurlPoint): void {
    const offset = offsetOf(hair, point);
    context.moveTo(point.x + point.normalX * offset, point.y + point.normalY * offset);
  }

  function lineTo(hair: Hair, point: CurlPoint): void {
    const offset = offsetOf(hair, point);
    context.lineTo(point.x + point.normalX * offset, point.y + point.normalY * offset);
  }

  /** A mecha é uma fita: larga de frente, estreita de lado, e cada fio vagueia um pouco dentro dela. */
  function offsetOf(hair: Hair, { turn, distance, fullness }: CurlPoint): number {
    const ribbon = shape.fold > 0.5 ? 0.8 : 1 - 0.45 * mix(0.5, 1, Math.abs(Math.cos(turn + 0.6)));
    const wander = Math.sin((distance / (38 * scale)) * hair.frequency + hair.phase);
    const offset = hair.side * ribbon + shape.looseness * 0.45 * wander;
    return offset * spread * mix(0.2, 1, fullness);
  }
}

/** Os trechos em que o fio passa na frente, um por volta. */
function frontCrests(points: readonly CurlPoint[]): CurlPoint[][] {
  const crests: CurlPoint[][] = [];
  let current: CurlPoint[] = [];
  for (const point of points) {
    if (point.depth > FRONT_DEPTH) {
      current.push(point);
    } else if (current.length > 0) {
      crests.push(current);
      current = [];
    }
  }
  return current.length > 0 ? [...crests, current] : crests;
}

function blend(from: Rgb, to: Rgb, amount: number): Rgb {
  return [mix(from[0], to[0], amount), mix(from[1], to[1], amount), mix(from[2], to[2], amount)];
}

function toCss(color: Rgb, brightness: number): string {
  return `rgb(${color.map((channel) => Math.round(channel * brightness)).join(' ')})`;
}

/** Número de 0 a 1 que parece sorteado, mas é sempre o mesmo para o mesmo índice. */
function noise(index: number): number {
  const wave = Math.sin(index * 127.1 + 11.7) * 43758.5453;
  return wave - Math.floor(wave);
}
