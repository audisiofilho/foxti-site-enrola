// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { Link, useSearchParams } from 'wouter';
import type { ClientAppointment } from '../../domain/appointment';
import { useCatalog, useSalon, useSalonData } from '../../react/salon-context';
import { createCalendarFile, googleCalendarLink } from '../../text/calendar-invite';
import { bookingMessage } from '../../text/messages';
import { explain } from '../../text/problems';
import { formatTime, weekdayName } from '../../text/when';
import { Button, ButtonLink, buttonClass } from '../../ui/button';
import { Icon } from '../../ui/icon';
import { MessageBox } from '../../ui/message-box';
import { StrandCheck } from '../../ui/strand-check';
import { SiteFooter } from '../site-footer';
import { SiteHeader } from '../site-header';
import { AppointmentTicket } from './appointment-ticket';
import styles from './booked-page.module.css';

/** A tela de "marcado": confirma, entrega o código e o que levar para o calendário. */
export function BookedPage() {
  const [address] = useSearchParams();
  const code = address.get('codigo') ?? '';
  const found = useSalonData(({ booking }) => booking.findByCode(code), [code]);
  return (
    <>
      <SiteHeader ground="wall" />
      <main>
        {found.status === 'ready' && <Booked appointment={found.data} />}
        {found.status === 'failed' && (
          <section className={styles.missing}>
            <h1>Não achamos essa marcação</h1>
            <p>{explain(found.error)}</p>
            <ButtonLink href="/marcar">Marcar horário</ButtonLink>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}

function Booked({ appointment }: { appointment: ClientAppointment }) {
  const catalog = useCatalog();
  const { demo } = useSalon();
  const { code, date, startsAt, hair } = appointment;
  return (
    <>
      <section className={styles.opening}>
        <StrandCheck type={hair.type} className={styles.check} />
        <h1>Marcado</h1>
        <p>
          A gente espera você {weekdayName(date)}, às {formatTime(startsAt)}.
        </p>
      </section>
      <div className={styles.content}>
        <AppointmentTicket appointment={appointment} />
        <div className={styles.side}>
          {demo && (
            <section className={styles.otherSide}>
              <h2>Agora veja do lado do salão</h2>
              <p>A sua marcação já está na agenda da equipe, no lugar e no tempo certos.</p>
              <ButtonLink href={`/painel?codigo=${code}`}>Ver no painel da equipe</ButtonLink>
            </section>
          )}
          <section>
            <h2>Para não esquecer</h2>
            <div className={styles.calendars}>
              <Button
                look="outline"
                onClick={() => saveFile(createCalendarFile(appointment, catalog))}
              >
                <Icon name="download" /> Salvar no calendário
              </Button>
              <a
                className={buttonClass({ look: 'outline' })}
                href={googleCalendarLink(appointment, catalog)}
                target="_blank"
                rel="noreferrer"
              >
                <Icon name="agenda" /> Abrir no Google Agenda
              </a>
            </div>
          </section>
          <section>
            <h2>Mandar para alguém</h2>
            <MessageBox text={bookingMessage(appointment, catalog)} phone={null} />
          </section>
          <p>
            Mudou de ideia? <Link href={`/meu-horario?codigo=${code}`}>Remarcar ou cancelar</Link>
          </p>
        </div>
      </div>
    </>
  );
}

function saveFile(content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'enrola.ics';
  link.click();
  URL.revokeObjectURL(url);
}
