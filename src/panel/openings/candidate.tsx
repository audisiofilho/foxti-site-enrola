// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState } from 'react';
import { findServices } from '../../domain/catalog';
import type { WaitlistMatch } from '../../domain/openings';
import { findRecord } from '../../domain/records';
import { useSalon } from '../../react/salon-context';
import { openingMessage } from '../../text/messages';
import { formatDayAndMonth, formatDuration, formatTime } from '../../text/when';
import { formatPrice, joinWords } from '../../text/words';
import { Button } from '../../ui/button';
import { CurlGlyph } from '../../ui/curl-glyph';
import { MessageBox } from '../../ui/message-box';
import { useNotifier } from '../notifier';
import { usePanel } from '../panel-data';
import styles from './openings-page.module.css';

/** Uma pessoa que cabe no espaço: chamar primeiro, marcar quando ela disser que sim. */
export function Candidate({ match }: { match: WaitlistMatch }) {
  const { catalog, records } = usePanel();
  const { demo, staff } = useSalon();
  const { run } = useNotifier();
  const [isCalling, setIsCalling] = useState(false);
  const { entry, slot, quote } = match;
  const client = findRecord(records.clients, entry.clientId);
  const services = joinWords(findServices(catalog, entry.serviceIds).map(({ name }) => name));

  const book = () =>
    run(
      staff.bookFromWaitlist(entry.id, slot),
      `Marcado: ${client.name}, às ${formatTime(slot.startsAt)}. São ${formatPrice(quote.priceInCents)} que iam ficar parados.`,
    );

  return (
    <li className={styles.candidate}>
      <CurlGlyph type={entry.hair.type} length={30} className={styles.hair} />
      <div className={styles.who}>
        <h3>{client.name}</h3>
        <p>
          {services}. Leva {formatDuration(quote.minutes)} e dá {formatPrice(quote.priceInCents)}.
        </p>
        <p className={styles.waiting}>
          Na lista desde {formatDayAndMonth(entry.createdAt.date)}
          {entry.invitedAt && `. Mensagem mandada às ${formatTime(entry.invitedAt.minute)}`}
        </p>
      </div>
      <div className={styles.actions}>
        <Button look="outline" size="small" onClick={() => setIsCalling(!isCalling)}>
          {isCalling ? 'Fechar' : 'Ver a mensagem'}
        </Button>
        <Button size="small" onClick={() => void book()}>
          Marcar às {formatTime(slot.startsAt)}
        </Button>
      </div>
      {isCalling && (
        <div className={styles.message}>
          <MessageBox
            text={openingMessage(match, client.name, catalog)}
            phone={demo ? null : client.phone}
            onOpen={() => void run(staff.markInvited(entry.id))}
          />
        </div>
      )}
    </li>
  );
}
