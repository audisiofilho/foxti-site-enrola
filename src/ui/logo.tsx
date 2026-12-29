// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { curlLine } from '../curl/curl-path';
import {
  WORDMARK_END,
  WORDMARK_LETTER_HEIGHT,
  WORDMARK_PATH,
  WORDMARK_STROKE,
} from '../curl/wordmark';
import type { HairType } from '../domain/hair';

const MARGIN = 3;
const HEIGHT = 47;
const CURL_HEIGHT = WORDMARK_LETTER_HEIGHT * 0.42;

interface LogoProps {
  /** O cacho em que a palavra termina. No site, é o de quem está olhando. */
  type?: HairType;
  tailLength?: number;
  className?: string | undefined;
}

export function Logo({ type = '3B', tailLength = 62, className }: LogoProps) {
  const tail = curlLine(type, {
    length: tailLength,
    height: CURL_HEIGHT,
    strokeWidth: WORDMARK_STROKE,
    openOver: tailLength * 0.35,
    closeOver: tailLength * 0.3,
  });
  const width = WORDMARK_END.x + tailLength + CURL_HEIGHT + MARGIN * 2;
  return (
    <svg
      className={className}
      viewBox={`${-MARGIN} ${-MARGIN} ${width} ${HEIGHT + MARGIN}`}
      role="img"
      aria-label="Enrola"
      fill="none"
      stroke="currentColor"
      strokeWidth={WORDMARK_STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={WORDMARK_PATH} />
      <path d={tail} transform={`translate(${WORDMARK_END.x} ${WORDMARK_END.y})`} />
    </svg>
  );
}
