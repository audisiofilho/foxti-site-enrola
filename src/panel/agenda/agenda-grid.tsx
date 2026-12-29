// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useEffect, useRef, type CSSProperties } from 'react';
import type { Appointment } from '../../domain/appointment';
import type { Slot } from '../../domain/availability';
import type { Interval } from '../../domain/interval';
import type { TimeBlock } from '../../domain/records';
import type { LocalDate, MinuteOfDay } from '../../domain/salon-time';
import { formatSpan, formatTime } from '../../text/when';
import { CurlGlyph } from '../../ui/curl-glyph';
import { usePanel } from '../panel-data';
import { AgendaCard } from './agenda-card';
import styles from './agenda-grid.module.css';
import type { AgendaColumn, DayLayout } from './day-layout';
import { FreeSpace } from './free-space';

/** Quanto de passado fica à vista quando a agenda abre no meio do dia. */
const PAST_IN_VIEW = 75;

interface AgendaGridProps {
  date: LocalDate;
  layout: DayLayout;
  highlighted: string | null;
  onOpen: (appointment: Appointment) => void;
  onOpenBlock: (block: TimeBlock) => void;
  onBook: (slot: Slot) => void;
}

/** A agenda do dia, com uma coluna para cada pessoa da equipe. */
export function AgendaGrid({ layout, ...props }: AgendaGridProps) {
  const { date, highlighted } = props;
  const { now } = usePanel();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { hours, columns } = layout;
  const isToday = date === now.date;
  const openingMinute = isToday ? now.minute : hours.startsAt;

  useEffect(() => {
    const scroller = scrollerRef.current;
    const target = highlighted && scroller?.querySelector<HTMLElement>('[data-highlighted="true"]');
    if (target) {
      target.scrollIntoView({ block: 'center', inline: 'center' });
    } else if (scroller) {
      const minuteHeight = scroller.scrollHeight / (hours.endsAt - hours.startsAt);
      scroller.scrollTop = (openingMinute - PAST_IN_VIEW - hours.startsAt) * minuteHeight;
    }
    // Só ao abrir o dia. Depois disso, quem rola é a pessoa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, highlighted]);

  const hourMarks = Array.from(
    { length: (hours.endsAt - hours.startsAt) / 60 },
    (_, index) => hours.startsAt + index * 60,
  );

  return (
    <div
      ref={scrollerRef}
      className={styles.scroller}
      tabIndex={0}
      role="group"
      aria-label="Agenda do dia"
    >
      <div
        className={styles.grid}
        style={{ '--people': columns.length, ...place(hours, hours.startsAt) } as CSSProperties}
      >
        <div className={styles.corner} />
        {columns.map(({ professional, shift }) => (
          <header key={professional.id} className={styles.person}>
            <h2>{professional.name}</h2>
            <CurlGlyph type={professional.hair.type} length={26} />
            <p>{shift ? formatSpan(shift).replace('das ', '') : 'Folga'}</p>
          </header>
        ))}
        <div className={styles.hours} aria-hidden="true">
          {hourMarks.map((minute) => (
            <span key={minute} style={place({ startsAt: minute, endsAt: minute }, hours.startsAt)}>
              {formatTime(minute)}
            </span>
          ))}
        </div>
        {columns.map((column) => (
          <Column
            key={column.professional.id}
            column={column}
            dayStart={hours.startsAt}
            {...props}
          />
        ))}
        {isToday && now.minute > hours.startsAt && now.minute < hours.endsAt && (
          <div
            className={styles.now}
            style={place({ startsAt: now.minute, endsAt: now.minute }, hours.startsAt)}
          >
            <span>{formatTime(now.minute)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

interface ColumnProps extends Omit<AgendaGridProps, 'layout'> {
  column: AgendaColumn;
  dayStart: MinuteOfDay;
}

function Column({ column, date, dayStart, highlighted, onOpen, onOpenBlock, onBook }: ColumnProps) {
  const { professional, shift, appointments, missed, blocks, free } = column;
  return (
    <section
      className={styles.column}
      aria-label={`Agenda de ${professional.name}`}
      data-off={!shift}
    >
      {shift && <div className={styles.shift} style={place(shift, dayStart)} />}
      {shift?.lunch && (
        <p className={styles.closed} style={place(shift.lunch, dayStart)}>
          Intervalo
        </p>
      )}
      {blocks.map((block) => (
        <button
          key={block.id}
          type="button"
          className={styles.closed}
          style={place(block, dayStart)}
          onClick={() => onOpenBlock(block)}
        >
          {block.reason}
        </button>
      ))}
      {free.map((interval) => (
        <FreeSpace
          key={interval.startsAt}
          interval={interval}
          professional={professional}
          date={date}
          style={place(interval, dayStart)}
          onBook={(startsAt) => onBook({ date, startsAt, professionalId: professional.id })}
        />
      ))}
      {[...missed, ...appointments].map((appointment) => (
        <AgendaCard
          key={appointment.id}
          appointment={appointment}
          isHighlighted={appointment.code === highlighted}
          style={place(appointment, dayStart)}
          onOpen={() => onOpen(appointment)}
        />
      ))}
    </section>
  );
}

/** Onde o pedaço do dia cai na coluna. O CSS transforma minuto em altura. */
function place({ startsAt, endsAt }: Interval, dayStart: MinuteOfDay): CSSProperties {
  return { '--from': startsAt - dayStart, '--for': endsAt - startsAt } as CSSProperties;
}
