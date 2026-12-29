// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { CSSProperties, MouseEvent } from 'react';
import type { Professional } from '../../domain/catalog';
import { durationOf, overlaps, type Interval } from '../../domain/interval';
import { SLOT_MINUTES } from '../../domain/quote';
import type { LocalDate, MinuteOfDay } from '../../domain/salon-time';
import { formatDuration, formatSpan } from '../../text/when';
import { countOf } from '../../text/words';
import { usePanel } from '../panel-data';
import styles from './free-space.module.css';

interface FreeSpaceProps {
  interval: Interval;
  professional: Professional;
  date: LocalDate;
  style: CSSProperties;
  onBook: (startsAt: MinuteOfDay) => void;
}

/** Espaço livre na coluna. Tocar marca no lugar do toque; pelo teclado, no começo do espaço. */
export function FreeSpace({ interval, professional, date, style, onBook }: FreeSpaceProps) {
  const { openings } = usePanel();
  const waiting = openings.find(
    ({ opening }) =>
      opening.professionalId === professional.id &&
      opening.date === date &&
      overlaps(opening, interval),
  )?.matches.length;

  // Quinze minutos são só o respiro entre dois atendimentos.
  const isWorthSaying = durationOf(interval) > SLOT_MINUTES;

  const book = (event: MouseEvent<HTMLButtonElement>) => {
    const isPointer = event.detail > 0;
    onBook(isPointer ? minuteUnder(event, interval) : interval.startsAt);
  };

  return (
    <button
      type="button"
      className={styles.free}
      style={style}
      data-waiting={Boolean(waiting)}
      onClick={book}
    >
      <span className={isWorthSaying ? undefined : 'visually-hidden'}>
        {waiting
          ? `Vagou. ${countOf(waiting, 'pessoa', 'pessoas')} da lista ${waiting === 1 ? 'cabe' : 'cabem'}`
          : `Livre, ${formatDuration(durationOf(interval))}`}
      </span>
      <span className="visually-hidden">
        {' '}
        com {professional.name}, {formatSpan(interval)}. Marcar aqui.
      </span>
    </button>
  );
}

function minuteUnder(event: MouseEvent<HTMLElement>, interval: Interval): MinuteOfDay {
  const { top, height } = event.currentTarget.getBoundingClientRect();
  const minutes = ((event.clientY - top) / height) * durationOf(interval);
  return interval.startsAt + Math.floor(minutes / SLOT_MINUTES) * SLOT_MINUTES;
}
