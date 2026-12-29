// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useRef } from 'react';
import { curlLine } from '../../curl/curl-path';
import { WORDMARK_PATH } from '../../curl/wordmark';
import type { HairType } from '../../domain/hair';
import { useElementWidth } from '../../ui/use-element-width';
import styles from './facade.module.css';

const WIRE = { height: 60, curl: 15, stroke: 2.5, curlLength: 250 };
const PHONE_WIDTH = 390;

/**
 * A frente do salão, uma casa de platibanda do interior, com cadeira na calçada. O fio do poste
 * enrola em cima dela, no cacho de quem está olhando.
 */
export function Facade({ type }: { type: HairType }) {
  const streetRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(streetRef, PHONE_WIDTH);
  return (
    <div ref={streetRef} className={styles.street} role="img" aria-label={DESCRIPTION}>
      <Wire type={type} width={width} />
      <svg className={styles.house} viewBox="0 0 640 430" aria-hidden="true">
        <House />
        <Chair x={118} />
        <Chair x={188} />
      </svg>
    </div>
  );
}

const DESCRIPTION =
  'Desenho da frente do salão: casa verde-água com porta e janelas azuis, o nome Enrola pintado no alto e duas cadeiras na calçada.';

function Wire({ type, width }: { type: HairType; width: number }) {
  const curlLength = Math.min(WIRE.curlLength, width * 0.5);
  const start = (width - curlLength) / 2;
  const curl = curlLine(type, {
    length: curlLength,
    height: WIRE.curl,
    strokeWidth: WIRE.stroke,
    openOver: curlLength * 0.22,
    closeOver: curlLength * 0.3,
    tipRadius: 0,
  });
  const middle = WIRE.height / 2;
  return (
    <svg className={styles.wire} width={width} height={WIRE.height} aria-hidden="true">
      <path d={`M-4 ${middle - 9}Q${start / 2} ${middle + 7} ${start} ${middle}`} />
      <path d={curl} transform={`translate(${start} ${middle})`} />
      <path
        d={`M${start + curlLength} ${middle}Q${width - start / 2} ${middle + 7} ${width + 4} ${middle - 9}`}
      />
    </svg>
  );
}

function House() {
  return (
    <>
      {/* Parede e platibanda: o recorte do alto é o que dá cara a esse tipo de casa. */}
      <path
        className={styles.wall}
        d="M40 392V112H56V84H128V60H200C200 26 250 8 320 8C390 8 440 26 440 60H512V84H584V112H600V392Z"
      />
      <path
        className={styles.trim}
        d="M40 112H56V84H128V60H200C200 26 250 8 320 8C390 8 440 26 440 60H512V84H584V112H600"
      />
      <path className={styles.frieze} d="M40 150H600M40 166H600" />
      <path className={styles.base} d="M40 340H600V392H40Z" />
      <g className={styles.sign} transform="translate(207 62) scale(1.31)">
        <path d={WORDMARK_PATH} />
      </g>
      <Diamond x={92} />
      <Diamond x={548} />
      <Window x={98} />
      <Window x={446} />
      <Door />
    </>
  );
}

function Diamond({ x }: { x: number }) {
  return <path className={styles.ornament} d={`M${x} 98L${x + 22} 118L${x} 138L${x - 22} 118Z`} />;
}

function Window({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 200)`}>
      <path className={styles.trimBlock} d="M-10 -12H106V118H-10Z" />
      <path className={styles.wood} d="M0 0H46V106H0ZM50 0H96V106H50Z" />
      <path className={styles.slats} d={SLATS} />
      <path className={styles.trimBlock} d="M-16 112H112V122H-16Z" />
    </g>
  );
}

const SLATS = [12, 24, 36, 48, 60, 72, 84, 96].map((y) => `M7 ${y}H39M57 ${y}H89`).join('');

function Door() {
  return (
    <g transform="translate(262 186)">
      <path className={styles.trimBlock} d="M-12 206V34C-12 -6 128 -6 128 34V206Z" />
      <path className={styles.inside} d="M0 206V40C0 8 116 8 116 40V206Z" />
      <path className={styles.wood} d="M0 206V40C0 22 24 14 40 12V206Z" />
      <path
        className={styles.slats}
        d="M8 60H32M8 74H32M8 88H32M8 102H32M8 116H32M8 150H32V190H8Z"
      />
      <path className={styles.lamp} d="M78 14V56" />
      <circle className={styles.bulb} cx="78" cy="64" r="9" />
      <path className={styles.mirror} d="M62 98H100V176H62Z" />
    </g>
  );
}

/** Cadeira de macarrão, a de sentar na calçada no fim da tarde. */
function Chair({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 292)`}>
      <path className={styles.chairStrings} d={CHAIR_STRINGS} />
      <path
        className={styles.chairFrame}
        d="M4 66C2 40 2 22 8 10C12 0 44 0 48 10C54 22 54 40 52 66M4 66H52M8 66L2 108M48 66L54 108M10 88H46"
      />
    </g>
  );
}

const CHAIR_STRINGS = [13, 20, 28, 36, 43].map((x) => `M${x} 6V64`).join('');
