// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { HairType } from '../domain/hair';
import { shapeAt, shapeOf, type CurlShape } from './shapes';
import type { Point } from './guide';
import { traceCurl, type TraceOptions } from './trace';

export interface LineOptions extends Pick<
  TraceOptions,
  'length' | 'openOver' | 'closeOver' | 'tipRadius'
> {
  /** Altura da volta, do eixo até a ponta. */
  height: number;
  strokeWidth: number;
}

/** Folga mínima entre uma volta e outra, em larguras de traço, para o desenho pequeno não borrar. */
const TIGHTEST_PITCH_IN_STROKES = 3.3;

/** O cacho em uma linha só, para logo, ícone, divisória e barra de tempo. Todos com a mesma altura. */
export function curlLine(type: HairType, options: LineOptions): string {
  return toPath(traceCurl(miniature(shapeOf(type), options), options));
}

/** Uma linha que começa no 2A e termina no 4C: o trilho do controle. */
export function scaleLine(options: LineOptions, positionAt: (progress: number) => number): string {
  return toPath(
    traceCurl((progress) => miniature(shapeAt(positionAt(progress)), options), options),
  );
}

export function toPath(points: readonly Point[]): string {
  return points
    .map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${round(x)} ${round(y)}`)
    .join('');
}

function miniature(shape: CurlShape, { height, strokeWidth }: LineOptions): CurlShape {
  const scale = height / shape.radius;
  return {
    ...shape,
    radius: height,
    pitch: Math.max(shape.pitch * scale, strokeWidth * TIGHTEST_PITCH_IN_STROKES),
  };
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}
