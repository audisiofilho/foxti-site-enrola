// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useEffect, useId, useRef } from 'react';
import type { DayStatus } from '../domain/availability';
import type { LocalDate } from '../domain/salon-time';
import { dayOfMonth, formatDay, monthName, shortWeekdayName } from '../text/when';
import { Icon } from '../ui/icon';
import styles from './day-strip.module.css';

export interface DayOption {
  date: LocalDate;
  status: DayStatus;
}

const STATUS_NAMES: Readonly<Record<Exclude<DayStatus, 'open'>, string>> = {
  closed: 'fechado',
  dayOff: 'folga',
  full: 'cheio',
};

const PAGE_IN_DAYS = 5;

interface DayStripProps {
  days: readonly DayOption[];
  selected: LocalDate | null;
  onSelect: (date: LocalDate) => void;
}

/** Os dias da agenda em uma faixa. Dia cheio pode ser escolhido: é lá que mora a lista de espera. */
export function DayStrip({ days, selected, onSelect }: DayStripProps) {
  const name = useId();
  const listRef = useRef<HTMLFieldSetElement>(null);

  useEffect(() => {
    const strip = listRef.current;
    const current = strip?.querySelector<HTMLElement>('[data-selected="true"]');
    if (!strip || !current) return;
    const isHidden =
      current.offsetLeft < strip.scrollLeft ||
      current.offsetLeft + current.offsetWidth > strip.scrollLeft + strip.clientWidth;
    if (isHidden) strip.scrollTo({ left: current.offsetLeft - current.offsetWidth });
  }, [selected]);

  const turnPage = (direction: 1 | -1) => {
    const strip = listRef.current;
    const cell = strip?.firstElementChild?.nextElementSibling;
    if (!strip || !(cell instanceof HTMLElement)) return;
    strip.scrollBy({ left: direction * PAGE_IN_DAYS * cell.offsetWidth, behavior: 'smooth' });
  };

  return (
    <div className={styles.frame}>
      <button
        type="button"
        className={styles.page}
        onClick={() => turnPage(-1)}
        aria-label="Dias anteriores"
      >
        <Icon name="chevronLeft" />
      </button>
      <fieldset ref={listRef} className={styles.strip}>
        <legend className="visually-hidden">Dia</legend>
        {days.map(({ date, status }) => (
          <label
            key={date}
            className={styles.day}
            data-status={status}
            data-selected={date === selected}
          >
            <input
              type="radio"
              name={name}
              checked={date === selected}
              disabled={status === 'closed' || status === 'dayOff'}
              onChange={() => onSelect(date)}
              aria-label={describeDay(date, status)}
            />
            <span aria-hidden="true">{shortWeekdayName(date)}</span>
            <strong aria-hidden="true">{dayOfMonth(date)}</strong>
            <small aria-hidden="true">
              {status === 'open' ? monthName(date).slice(0, 3) : STATUS_NAMES[status]}
            </small>
          </label>
        ))}
      </fieldset>
      <button
        type="button"
        className={styles.page}
        onClick={() => turnPage(1)}
        aria-label="Próximos dias"
      >
        <Icon name="chevronRight" />
      </button>
    </div>
  );
}

function describeDay(date: LocalDate, status: DayStatus): string {
  return status === 'open' ? formatDay(date) : `${formatDay(date)}, ${STATUS_NAMES[status]}`;
}
