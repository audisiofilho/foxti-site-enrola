// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { CSSProperties } from 'react';
import { isLate, minutesUntilStart, type Appointment } from '../../domain/appointment';
import { findServices } from '../../domain/catalog';
import { durationOf } from '../../domain/interval';
import { findRecord } from '../../domain/records';
import { formatDuration, formatTime } from '../../text/when';
import { STATUS_NAMES, joinWords } from '../../text/words';
import { CurlGlyph } from '../../ui/curl-glyph';
import { usePanel } from '../panel-data';
import styles from './agenda-card.module.css';

const SHORT_MINUTES = 40;

interface AgendaCardProps {
  appointment: Appointment;
  isHighlighted: boolean;
  style: CSSProperties;
  onOpen: () => void;
}

/** Um atendimento na grade. A cor diz a situação e o fio diz que cabelo vem aí. */
export function AgendaCard({ appointment, isHighlighted, style, onOpen }: AgendaCardProps) {
  const { now, catalog, records } = usePanel();
  const { status, startsAt, endsAt, hair, serviceIds, clientId } = appointment;
  const client = findRecord(records.clients, clientId);
  const services = joinWords(findServices(catalog, serviceIds).map(({ name }) => name));
  const late = isLate(appointment, catalog.policy, now);
  const label = late
    ? `Atraso de ${formatDuration(-minutesUntilStart(appointment, now))}`
    : STATUS_NAMES[status];

  return (
    <button
      type="button"
      className={styles.card}
      style={style}
      data-status={late ? 'late' : status}
      data-short={durationOf(appointment) < SHORT_MINUTES}
      data-highlighted={isHighlighted}
      onClick={onOpen}
    >
      <span className={styles.top}>
        <span>
          {formatTime(startsAt)}
          <span className="visually-hidden"> até {formatTime(endsAt)}, </span>
        </span>
        <CurlGlyph type={hair.type} length={26} className={styles.hair} />
      </span>
      <strong>{client.name}</strong>
      <span className={styles.services}>{services}</span>
      <em className={status === 'confirmed' && !late ? 'visually-hidden' : undefined}>{label}</em>
    </button>
  );
}
