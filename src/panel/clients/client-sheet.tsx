// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState, type SubmitEvent } from 'react';
import { byStart, type Appointment } from '../../domain/appointment';
import { findProfessional, findServices } from '../../domain/catalog';
import { summarizeClient, type Client } from '../../domain/client';
import { useSalon } from '../../react/salon-context';
import { formatShortDay, formatTime } from '../../text/when';
import {
  STATUS_NAMES,
  capitalize,
  countOf,
  describeHair,
  formatPhone,
  formatPrice,
  joinWords,
} from '../../text/words';
import { Button } from '../../ui/button';
import { CurlGlyph } from '../../ui/curl-glyph';
import { TextArea } from '../../ui/field';
import { Icon } from '../../ui/icon';
import { useNotifier } from '../notifier';
import { usePanel } from '../panel-data';
import styles from './client-sheet.module.css';

interface ClientSheetProps {
  client: Client;
  onClose: () => void;
}

/** A ficha: cabelo, o que o salão precisa lembrar e tudo que já aconteceu. */
export function ClientSheet({ client, onClose }: ClientSheetProps) {
  const { records } = usePanel();
  const { staff } = useSalon();
  const { run } = useNotifier();
  const [note, setNote] = useState(client.salonNote);
  const { visits, noShows, spentInCents } = summarizeClient(client.id, records.appointments);
  const history = records.appointments
    .filter(({ clientId }) => clientId === client.id)
    .toSorted(byStart)
    .toReversed();

  const saveNote = (event: SubmitEvent) => {
    event.preventDefault();
    void run(staff.saveClient({ ...client, salonNote: note.trim() }), 'Recado guardado na ficha.');
  };

  return (
    <article className={styles.sheet}>
      <Button look="quiet" size="small" className={styles.back} onClick={onClose}>
        <Icon name="chevronLeft" size={20} /> Todas as fichas
      </Button>
      <header>
        <h2>{client.name}</h2>
        <p className={styles.hair}>
          <CurlGlyph type={client.hair.type} length={56} /> {capitalize(describeHair(client.hair))}
        </p>
        <p>{formatPhone(client.phone)}</p>
      </header>
      <dl className={styles.numbers}>
        <div>
          <dt>Visitas</dt>
          <dd>{visits}</dd>
        </div>
        <div data-warning={noShows > 0}>
          <dt>Faltas</dt>
          <dd>{noShows}</dd>
        </div>
        <div>
          <dt>Já deixou</dt>
          <dd>{formatPrice(spentInCents)}</dd>
        </div>
      </dl>
      <form className={styles.note} onSubmit={saveNote}>
        <TextArea
          label="Recado do salão"
          hint="Só a equipe vê. Aparece quando alguém abre o atendimento."
          maxLength={240}
          value={note}
          onChange={({ target }) => setNote(target.value)}
        />
        <Button type="submit" size="small" disabled={note.trim() === client.salonNote}>
          Guardar o recado
        </Button>
      </form>
      <section>
        <h3>{countOf(history.length, 'atendimento', 'atendimentos')}</h3>
        {history.length === 0 && <p>Ainda não marcou nada.</p>}
        <ol className={styles.history}>
          {history.map((appointment) => (
            <HistoryItem key={appointment.id} appointment={appointment} />
          ))}
        </ol>
      </section>
    </article>
  );
}

function HistoryItem({ appointment }: { appointment: Appointment }) {
  const { catalog } = usePanel();
  const { date, startsAt, serviceIds, professionalId, priceInCents, status, note } = appointment;
  const services = joinWords(findServices(catalog, serviceIds).map(({ name }) => name));
  return (
    <li data-status={status}>
      <p>
        <strong>
          {capitalize(formatShortDay(date))}, às {formatTime(startsAt)}
        </strong>
        <span>{STATUS_NAMES[status]}</span>
      </p>
      <p>
        {services}, com {findProfessional(catalog, professionalId).name},{' '}
        {formatPrice(priceInCents)}
      </p>
      {note && <p className={styles.quote}>“{note}”</p>}
    </li>
  );
}
