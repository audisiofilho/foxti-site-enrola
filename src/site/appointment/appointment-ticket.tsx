// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState } from 'react';
import type { ClientAppointment } from '../../domain/appointment';
import { findProfessional, findServices } from '../../domain/catalog';
import { durationOf } from '../../domain/interval';
import { useCatalog } from '../../react/salon-context';
import { formatDay, formatDuration, formatTime } from '../../text/when';
import { capitalize, describeHair, formatCode, formatPrice, joinWords } from '../../text/words';
import { Icon } from '../../ui/icon';
import styles from './appointment-ticket.module.css';

/** O atendimento em um bilhete: quando, com quem, quanto e o código para mudar. */
export function AppointmentTicket({ appointment }: { appointment: ClientAppointment }) {
  const catalog = useCatalog();
  const { date, startsAt, endsAt, professionalId, serviceIds, hair, priceInCents } = appointment;
  const services = findServices(catalog, serviceIds).map(({ name }) => name);
  return (
    <div className={styles.ticket} data-status={appointment.status}>
      <p className={styles.when}>
        <span>
          {capitalize(formatDay(date))}
          {appointment.status === 'cancelled' && <em>, cancelado</em>}
        </span>
        <strong>
          {formatTime(startsAt)} <small>até {formatTime(endsAt)}</small>
        </strong>
      </p>
      <dl className={styles.details}>
        <dt>Serviços</dt>
        <dd>{joinWords(services)}</dd>
        <dt>Com</dt>
        <dd>{findProfessional(catalog, professionalId).name}</dd>
        <dt>Cabelo</dt>
        <dd>{capitalize(describeHair(hair))}</dd>
        <dt>Tempo</dt>
        <dd>{formatDuration(durationOf(appointment))}</dd>
        <dt>Preço</dt>
        <dd>{formatPrice(priceInCents)}, pago no salão</dd>
      </dl>
      <CodeStub code={appointment.code} />
    </div>
  );
}

function CodeStub({ code }: { code: string }) {
  const [isCopied, setIsCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setIsCopied(true);
  };
  return (
    <div className={styles.stub}>
      <p>
        <span>Seu código</span>
        <strong>{formatCode(code)}</strong>
      </p>
      <button type="button" onClick={() => void copy()}>
        <Icon name={isCopied ? 'check' : 'copy'} size={20} />
        {isCopied ? 'Copiado' : 'Copiar'}
      </button>
    </div>
  );
}
