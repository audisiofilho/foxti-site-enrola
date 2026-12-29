// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { bend, guideThrough, type Point } from '../curl/guide';
import { shapeOf } from '../curl/shapes';
import { traceCurl } from '../curl/trace';
import type { HairType } from '../domain/hair';
import styles from './strand-check.module.css';

const STROKE = 6;
const CURL_RADIUS = 11;
/** O sinal de certo: desce curto, vira na ponta de baixo e sobe comprido. */
const CHECK: readonly Point[] = [
  { x: 14, y: 74 },
  { x: 40, y: 100 },
  { x: 49, y: 107 },
  { x: 57, y: 106 },
  { x: 64, y: 98 },
  { x: 150, y: 18 },
];

/** O sinal de confirmado, desenhado com a mecha: ela enrola enquanto sobe. */
export function StrandCheck({ type, className }: { type: HairType; className?: string }) {
  const guide = guideThrough(CHECK);
  const shape = shapeOf(type);
  const curl = traceCurl(
    {
      ...shape,
      radius: CURL_RADIUS,
      pitch: Math.max((shape.pitch * CURL_RADIUS) / shape.radius, STROKE * 2.6),
      drift: 0,
    },
    { length: guide.length, openOver: guide.length * 0.75, closeOver: 30 },
  );
  const path = bend(curl, guide)
    .map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join('');
  return (
    <svg className={className} viewBox="0 0 172 122" aria-hidden="true">
      <path className={styles.line} d={path} pathLength={1} strokeWidth={STROKE} />
    </svg>
  );
}
