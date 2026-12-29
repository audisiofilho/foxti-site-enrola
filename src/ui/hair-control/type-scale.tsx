// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useRef, type CSSProperties } from 'react';
import { scaleLine } from '../../curl/curl-path';
import { HAIR_TYPES, familyOf, type HairType } from '../../domain/hair';
import { FAMILY_NAMES, TYPE_DESCRIPTIONS } from '../../text/words';
import { useElementWidth } from '../use-element-width';
import styles from './type-scale.module.css';
import type { ScaleDrag } from './use-scale-drag';

const TRACK_HEIGHT = 40;
const CURL_HEIGHT = 9;
const STROKE = 2;
const PHONE_WIDTH = 350;

interface TypeScaleProps {
  type: HairType;
  onChange: (type: HairType) => void;
  drag: ScaleDrag;
}

/** O controle do tipo de cabelo. O trilho é a própria escala: começa em onda e termina em Z. */
export function TypeScale({ type, onChange, drag }: TypeScaleProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(trackRef, PHONE_WIDTH);
  const track = scaleLine(
    { length: width, height: CURL_HEIGHT, strokeWidth: STROKE },
    (progress) => progress * HAIR_TYPES.length - 0.5,
  );
  const center = `${((drag.position + 0.5) / HAIR_TYPES.length) * 100}%`;

  return (
    <div ref={trackRef} className={styles.scale} {...drag.onTrack}>
      <svg className={styles.track} width={width} height={TRACK_HEIGHT} aria-hidden="true">
        <path d={track} transform={`translate(0 ${TRACK_HEIGHT / 2})`} strokeWidth={STROKE} />
      </svg>
      <input
        className={styles.input}
        type="range"
        min={0}
        max={HAIR_TYPES.length - 1}
        value={HAIR_TYPES.indexOf(type)}
        onChange={(event) => onChange(HAIR_TYPES[Number(event.target.value)] ?? type)}
        aria-label="Tipo do seu cabelo"
        aria-valuetext={`${type}, ${FAMILY_NAMES[familyOf(type)]}, ${TYPE_DESCRIPTIONS[type]}`}
      />
      <span className={styles.thumb} style={{ '--center': center } as CSSProperties} />
      <ol className={styles.marks} aria-hidden="true">
        {HAIR_TYPES.map((mark) => (
          <li key={mark} className={mark === type ? styles.current : undefined}>
            {mark}
          </li>
        ))}
      </ol>
    </div>
  );
}
