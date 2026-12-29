// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { curlLine } from '../curl/curl-path';
import type { HairType } from '../domain/hair';

const HEIGHT = 16;
const STROKE = 1.75;
const MARGIN = 2;

interface CurlGlyphProps {
  type: HairType;
  /** Comprimento do fio, em pixels. */
  length?: number;
  className?: string | undefined;
}

/** O tipo de cabelo em miniatura. Enfeita um nome que já está escrito ao lado. */
export function CurlGlyph({ type, length = 40, className }: CurlGlyphProps) {
  const width = length + MARGIN * 2;
  const line = curlLine(type, { length, height: HEIGHT / 2 - MARGIN, strokeWidth: STROKE });
  return (
    <svg
      className={className}
      viewBox={`0 0 ${width} ${HEIGHT}`}
      width={width}
      height={HEIGHT}
      aria-hidden="true"
    >
      <path
        d={line}
        transform={`translate(${MARGIN} ${HEIGHT / 2})`}
        fill="none"
        stroke="currentColor"
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
