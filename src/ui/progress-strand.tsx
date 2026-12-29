// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useRef } from 'react';
import { curlLine } from '../curl/curl-path';
import type { HairType } from '../domain/hair';
import styles from './progress-strand.module.css';
import { useEased } from './use-eased';
import { useElementWidth } from './use-element-width';

const HEIGHT = 18;
const CURL_HEIGHT = 5.5;
const STROKE = 2;
const CLOSING = 26;

interface ProgressStrandProps {
  type: HairType;
  /** Quantos passos já foram feitos. */
  done: number;
  total: number;
  className?: string | undefined;
}

/** O andamento da marcação: o fio começa liso e vai enrolando a cada passo pronto. */
export function ProgressStrand({ type, done, total, className }: ProgressStrandProps) {
  const ref = useRef<HTMLDivElement>(null);
  const width = useElementWidth(ref, 350);
  const curled = useEased(done / total) * (width - STROKE);
  const middle = HEIGHT / 2;
  return (
    <div
      ref={ref}
      className={className}
      role="progressbar"
      aria-label="Andamento da marcação"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      aria-valuetext={`${done} de ${total} passos prontos`}
    >
      <svg className={styles.strand} width={width} height={HEIGHT} aria-hidden="true">
        <path className={styles.straight} d={`M${curled + 1} ${middle}H${width - 1}`} />
        {curled > CLOSING && (
          <path
            d={curlLine(type, {
              length: curled,
              height: CURL_HEIGHT,
              strokeWidth: STROKE,
              closeOver: CLOSING,
              tipRadius: 0,
            })}
            transform={`translate(1 ${middle})`}
          />
        )}
      </svg>
    </div>
  );
}
