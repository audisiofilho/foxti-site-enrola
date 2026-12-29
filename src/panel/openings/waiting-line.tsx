// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { findProfessional, findServices } from '../../domain/catalog';
import { findRecord } from '../../domain/records';
import { minutesBetween } from '../../domain/salon-time';
import type { WaitlistEntry } from '../../domain/waitlist';
import { useSalon } from '../../react/salon-context';
import { formatShortDay } from '../../text/when';
import { PERIOD_NAMES, joinWords } from '../../text/words';
import { Button } from '../../ui/button';
import { CurlGlyph } from '../../ui/curl-glyph';
import { useNotifier } from '../notifier';
import { usePanel } from '../panel-data';
import styles from './waiting-line.module.css';

/** A lista de espera inteira, para quem ainda não coube em lugar nenhum. */
export function WaitingLine() {
  const { now, records } = usePanel();
  const waiting = records.waitlist
    .filter(({ dates }) => dates.some((date) => date >= now.date))
    .toSorted((a, b) => minutesBetween(b.createdAt, a.createdAt));
  return (
    <section>
      <h2 className={styles.title}>Na lista de espera ({waiting.length})</h2>
      {waiting.length === 0 ? (
        <p>Ninguém esperando. Quem não acha horário no site pode entrar na lista por lá.</p>
      ) : (
        <ol className={styles.list}>
          {waiting.map((entry) => (
            <Waiting key={entry.id} entry={entry} />
          ))}
        </ol>
      )}
    </section>
  );
}

function Waiting({ entry }: { entry: WaitlistEntry }) {
  const { catalog, records } = usePanel();
  const { staff } = useSalon();
  const { run } = useNotifier();
  const client = findRecord(records.clients, entry.clientId);
  const services = joinWords(findServices(catalog, entry.serviceIds).map(({ name }) => name));
  const periods = joinWords(entry.periods.map((period) => PERIOD_NAMES[period].toLowerCase()));
  const only = entry.professionalId
    ? `, só com ${findProfessional(catalog, entry.professionalId).name}`
    : '';
  return (
    <li>
      <CurlGlyph type={entry.hair.type} length={30} className={styles.hair} />
      <div>
        <strong>{client.name}</strong>
        <p>
          {services}
          {only}. Pode {joinWords(entry.dates.map(formatShortDay))}, de {periods}.
        </p>
      </div>
      <Button
        look="quiet"
        size="small"
        aria-label={`Tirar ${client.name} da lista`}
        onClick={() => void run(staff.removeFromWaitlist(entry.id), 'Saiu da lista de espera.')}
      >
        Tirar
      </Button>
    </li>
  );
}
