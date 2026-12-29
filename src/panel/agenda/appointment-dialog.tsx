// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState } from 'react';
import { Link } from 'wouter';
import {
  nextStatuses,
  type Appointment,
  type AppointmentOrigin,
  type AppointmentStatus,
} from '../../domain/appointment';
import { findProfessional, findServices } from '../../domain/catalog';
import { summarizeClient } from '../../domain/client';
import { findRecord } from '../../domain/records';
import { useSalon } from '../../react/salon-context';
import { reminderMessage } from '../../text/messages';
import { formatDay, formatSpan } from '../../text/when';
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
import { OpenDialog } from '../../ui/dialog';
import { MessageBox } from '../../ui/message-box';
import { useNotifier } from '../notifier';
import { usePanel } from '../panel-data';
import styles from './appointment-dialog.module.css';
import { MoveAppointment } from './move-appointment';

const ORIGIN_NAMES: Readonly<Record<AppointmentOrigin, string>> = {
  site: 'Marcou pelo site',
  panel: 'Marcado na recepção',
  waitlist: 'Veio da lista de espera',
};

type View = 'details' | 'move' | 'message' | 'cancel';

interface AppointmentDialogProps {
  appointment: Appointment;
  onClose: () => void;
}

/** Tudo sobre um atendimento, com o próximo passo dele em primeiro lugar. */
export function AppointmentDialog({ appointment, onClose }: AppointmentDialogProps) {
  const { catalog, records } = usePanel();
  const { demo, staff } = useSalon();
  const { run } = useNotifier();
  const [view, setView] = useState<View>('details');
  const client = findRecord(records.clients, appointment.clientId);

  const cancel = async () => {
    const wasDone = await run(
      staff.changeStatus(appointment.id, 'cancelled'),
      'Cancelado. Em Encaixes você vê quem da lista cabe no lugar.',
    );
    if (wasDone) onClose();
  };

  return (
    <OpenDialog title={client.name} onClose={onClose}>
      {view === 'details' && <Details appointment={appointment} onView={setView} />}
      {view === 'move' && (
        <MoveAppointment
          appointment={appointment}
          onDone={onClose}
          onGiveUp={() => setView('details')}
        />
      )}
      {view === 'message' && (
        <>
          <MessageBox
            text={reminderMessage(appointment, client.name, catalog)}
            phone={demo ? null : client.phone}
          />
          <Button look="quiet" onClick={() => setView('details')}>
            Voltar
          </Button>
        </>
      )}
      {view === 'cancel' && (
        <>
          <p>O horário volta para a agenda na hora. Não dá para desfazer.</p>
          <div className={styles.actions}>
            <Button onClick={() => void cancel()}>Cancelar o atendimento</Button>
            <Button look="outline" onClick={() => setView('details')}>
              Voltar
            </Button>
          </div>
        </>
      )}
    </OpenDialog>
  );
}

interface DetailsProps {
  appointment: Appointment;
  onView: (view: View) => void;
}

function Details({ appointment, onView }: DetailsProps) {
  const { catalog, records } = usePanel();
  const { status, date, hair, priceInCents, note, origin, professionalId } = appointment;
  const client = findRecord(records.clients, appointment.clientId);
  const { noShows } = summarizeClient(client.id, records.appointments);
  const services = findServices(catalog, appointment.serviceIds).map(({ name }) => name);

  return (
    <>
      <div className={styles.summary}>
        <p>
          <strong>{capitalize(formatDay(date))}</strong>, {formatSpan(appointment)}, com{' '}
          {findProfessional(catalog, professionalId).name}
        </p>
        <p className={styles.hair}>
          <CurlGlyph type={hair.type} /> {capitalize(describeHair(hair))}
        </p>
        <p>
          {joinWords(services)}, {formatPrice(priceInCents)}
        </p>
        <p className={styles.minor}>
          {STATUS_NAMES[status]}. {ORIGIN_NAMES[origin]}. {formatPhone(client.phone)}
        </p>
      </div>
      {note && (
        <p className={styles.note}>
          <b>Recado:</b> {note}
        </p>
      )}
      {client.salonNote && (
        <p className={styles.note}>
          <b>Do salão:</b> {client.salonNote}
        </p>
      )}
      {noShows > 0 && (
        <p className={styles.warning}>Já faltou {countOf(noShows, 'vez', 'vezes')}.</p>
      )}
      <StatusActions appointment={appointment} />
      <div className={styles.links}>
        {status === 'confirmed' && (
          <Button look="quiet" size="small" onClick={() => onView('move')}>
            Remarcar
          </Button>
        )}
        <Button look="quiet" size="small" onClick={() => onView('message')}>
          Mandar mensagem
        </Button>
        <Link href={`/painel/clientes?ficha=${client.id}`}>Ver a ficha</Link>
        {(status === 'confirmed' || status === 'arrived') && (
          <Button look="quiet" size="small" onClick={() => onView('cancel')}>
            Cancelar
          </Button>
        )}
      </div>
    </>
  );
}

/** O nome de cada passo, conforme de onde se sai. Voltar não é o mesmo que avançar. */
function nameStep(from: AppointmentStatus, to: AppointmentStatus): string {
  if (to === 'arrived') {
    if (from === 'inService') return 'Voltar para a espera';
    return from === 'noShow' ? 'Chegou com atraso' : 'Chegou';
  }
  const names: Partial<Record<AppointmentStatus, string>> = {
    confirmed: 'Ainda não chegou',
    inService: 'Começar o atendimento',
    done: 'Concluir',
    noShow: 'Faltou',
  };
  return names[to] ?? STATUS_NAMES[to];
}

const STEPS_BACK: readonly string[] = ['Voltar para a espera', 'Ainda não chegou'];

function StatusActions({ appointment }: { appointment: Appointment }) {
  const { now } = usePanel();
  const { staff } = useSalon();
  const { run } = useNotifier();
  const steps = nextStatuses(appointment, now)
    .filter((next) => next !== 'cancelled')
    .map((next) => ({ next, name: nameStep(appointment.status, next) }));

  if (steps.length === 0) {
    return appointment.status === 'confirmed' ? (
      <p className={styles.minor}>No dia do atendimento, você marca aqui quando a pessoa chegar.</p>
    ) : null;
  }
  return (
    <div className={styles.actions}>
      {steps.map(({ next, name }) => (
        <Button
          key={next}
          look={next === 'noShow' || STEPS_BACK.includes(name) ? 'outline' : 'solid'}
          onClick={() => void run(staff.changeStatus(appointment.id, next))}
        >
          {name}
        </Button>
      ))}
    </div>
  );
}
