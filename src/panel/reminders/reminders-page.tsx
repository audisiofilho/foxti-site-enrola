// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState } from 'react';
import { byStart, type Appointment } from '../../domain/appointment';
import { findProfessional, findServices } from '../../domain/catalog';
import { nextOpenDay } from '../../domain/holidays';
import { findRecord } from '../../domain/records';
import { useSalon } from '../../react/salon-context';
import { reminderMessage } from '../../text/messages';
import { formatDay, formatTime } from '../../text/when';
import { countOf, joinWords } from '../../text/words';
import { Button } from '../../ui/button';
import { CurlGlyph } from '../../ui/curl-glyph';
import { Icon } from '../../ui/icon';
import { MessageBox } from '../../ui/message-box';
import { useNotifier } from '../notifier';
import { PageHeader, PanelPage } from '../page-header';
import { usePanel } from '../panel-data';
import styles from './reminders-page.module.css';

/** Quem vem no próximo dia de trabalho, uma mensagem de cada vez. */
export function RemindersPage() {
  const { now, catalog, records } = usePanel();
  const [openId, setOpenId] = useState<string | null>(null);
  const nextDay = nextOpenDay(now.date, catalog.closures);
  const expected = records.appointments
    .filter(({ date, status }) => date === nextDay && status === 'confirmed')
    .toSorted(byStart);
  const pending = expected.filter(({ remindedAt }) => !remindedAt);
  const current = openId ?? pending[0]?.id;

  return (
    <PanelPage>
      <PageHeader title="Lembretes">
        {expected.length === 0
          ? `Ninguém marcado para ${formatDay(nextDay)}. Quando alguém marcar, a mensagem aparece aqui.`
          : `${countOf(expected.length, 'pessoa vem', 'pessoas vêm')} ${formatDay(nextDay)}. ${describePending(pending.length)}`}
      </PageHeader>
      <ol className={styles.list}>
        {expected.map((appointment) => (
          <Reminder
            key={appointment.id}
            appointment={appointment}
            isOpen={appointment.id === current}
            onToggle={() => setOpenId(appointment.id === current ? '' : appointment.id)}
            // Mandou esta? A próxima da fila abre sozinha.
            onSent={() => setOpenId(null)}
          />
        ))}
      </ol>
    </PanelPage>
  );
}

function describePending(amount: number): string {
  if (amount === 0) return 'Todo mundo já foi avisado.';
  return amount === 1 ? 'Falta avisar 1.' : `Falta avisar ${amount}.`;
}

interface ReminderProps {
  appointment: Appointment;
  isOpen: boolean;
  onToggle: () => void;
  onSent: () => void;
}

function Reminder({ appointment, isOpen, onToggle, onSent }: ReminderProps) {
  const { catalog, records } = usePanel();
  const { demo, staff } = useSalon();
  const { run } = useNotifier();
  const { id, startsAt, hair, professionalId, serviceIds, remindedAt } = appointment;
  const client = findRecord(records.clients, appointment.clientId);
  const services = joinWords(findServices(catalog, serviceIds).map(({ name }) => name));

  const markSent = async (isSent: boolean) => {
    if (await run(staff.markReminded(id, isSent))) onSent();
  };

  return (
    <li className={styles.item} data-sent={remindedAt !== null}>
      <button type="button" className={styles.head} aria-expanded={isOpen} onClick={onToggle}>
        <span className={styles.time}>{formatTime(startsAt)}</span>
        <span className={styles.who}>
          <strong>{client.name}</strong>
          <span>
            {services}, com {findProfessional(catalog, professionalId).name}
          </span>
        </span>
        {remindedAt ? (
          <span className={styles.sent}>
            <Icon name="check" size={20} /> Aviso às {formatTime(remindedAt.minute)}
          </span>
        ) : (
          <CurlGlyph type={hair.type} length={30} className={styles.hair} />
        )}
      </button>
      {isOpen && (
        <div className={styles.message}>
          <MessageBox
            text={reminderMessage(appointment, client.name, catalog)}
            phone={demo ? null : client.phone}
            onOpen={() => void markSent(true)}
          />
          <Button look="quiet" size="small" onClick={() => void markSent(!remindedAt)}>
            {remindedAt ? 'Desmarcar o aviso' : 'Já avisei de outro jeito'}
          </Button>
        </div>
      )}
    </li>
  );
}
