// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState } from 'react';
import { useSearchParams } from 'wouter';
import { normalizeBookingCode } from '../../domain/booking-code';
import type { Slot } from '../../domain/availability';
import { closureOn, nextOpenDay, previousOpenDay } from '../../domain/holidays';
import { revenueOf } from '../../domain/metrics';
import { roundUpToSlot } from '../../domain/quote';
import { findRecord, type TimeBlock } from '../../domain/records';
import { isLocalDate, type LocalDate } from '../../domain/salon-time';
import { formatDayAndMonth, weekdayName } from '../../text/when';
import { capitalize, countOf, formatPrice } from '../../text/words';
import { Button } from '../../ui/button';
import { Icon } from '../../ui/icon';
import { usePanel } from '../panel-data';
import { AgendaGrid } from './agenda-grid';
import styles from './agenda-page.module.css';
import { AppointmentDialog } from './appointment-dialog';
import { BlockDialog } from './block-dialog';
import { layoutDay, type DayLayout } from './day-layout';
import { NewBookingDialog } from './new-booking-dialog';

/** A agenda do dia. O endereço guarda o dia e, vindo do site, o código que acabou de chegar. */
export function AgendaPage() {
  const { now, catalog, records } = usePanel();
  const [address, setAddress] = useSearchParams();
  const [openId, setOpenId] = useState<string | null>(null);
  const [openBlock, setOpenBlock] = useState<TimeBlock | null>(null);
  const [newSlot, setNewSlot] = useState<Slot | null>(null);

  const code = normalizeBookingCode(address.get('codigo') ?? '') || null;
  const justArrived = records.appointments.find((item) => item.code === code);
  const today = closureOn(now.date, catalog.closures)
    ? nextOpenDay(now.date, catalog.closures)
    : now.date;
  const asked = address.get('dia') ?? '';
  const date = isLocalDate(asked) ? asked : (justArrived?.date ?? today);
  const goTo = (next: LocalDate) => setAddress({ dia: next });

  const layout = layoutDay(date, catalog, records, now);
  const opened = records.appointments.find(({ id }) => id === openId);

  return (
    <div className={styles.page}>
      <header className={styles.toolbar}>
        <div className={styles.day}>
          <Button
            look="quiet"
            aria-label="Dia anterior"
            onClick={() => goTo(previousOpenDay(date, catalog.closures))}
          >
            <Icon name="chevronLeft" />
          </Button>
          <h1>
            {capitalize(weekdayName(date))}, {formatDayAndMonth(date)}
          </h1>
          <Button
            look="quiet"
            aria-label="Próximo dia"
            onClick={() => goTo(nextOpenDay(date, catalog.closures))}
          >
            <Icon name="chevronRight" />
          </Button>
          {date !== today && (
            <Button look="outline" size="small" onClick={() => goTo(today)}>
              Hoje
            </Button>
          )}
        </div>
        <DaySummary date={date} />
        {layout && (
          <Button size="small" onClick={() => setNewSlot(firstFree(layout, date, now.minute))}>
            <Icon name="plus" size={20} /> Novo horário
          </Button>
        )}
      </header>
      {justArrived?.date === date && (
        <p className={styles.arrival}>
          <Icon name="check" size={20} /> Acabou de chegar pelo site:{' '}
          <strong>{findRecord(records.clients, justArrived.clientId).name}</strong>
        </p>
      )}
      {layout ? (
        <AgendaGrid
          date={date}
          layout={layout}
          highlighted={justArrived?.code ?? null}
          onOpen={({ id }) => setOpenId(id)}
          onOpenBlock={setOpenBlock}
          onBook={setNewSlot}
        />
      ) : (
        <p className={styles.closed}>
          O salão não abre nesse dia: {closureOn(date, catalog.closures)?.reason}.
        </p>
      )}
      {opened && <AppointmentDialog appointment={opened} onClose={() => setOpenId(null)} />}
      {openBlock && <BlockDialog block={openBlock} onClose={() => setOpenBlock(null)} />}
      {newSlot && <NewBookingDialog slot={newSlot} onClose={() => setNewSlot(null)} />}
    </div>
  );
}

/** O dia em uma linha: quanta gente e quanto dinheiro. */
function DaySummary({ date }: { date: LocalDate }) {
  const { records } = usePanel();
  const ofDay = records.appointments.filter((item) => item.date === date);
  const { earnedInCents, bookedInCents } = revenueOf(ofDay);
  const missed = ofDay.filter(({ status }) => status === 'noShow').length;
  const people = ofDay.filter(({ status }) => status !== 'cancelled').length - missed;
  return (
    <p className={styles.summary}>
      {countOf(people, 'atendimento', 'atendimentos')}
      {missed > 0 && `, ${countOf(missed, 'falta', 'faltas')}`}
      {people > 0 && `, ${formatPrice(earnedInCents + bookedInCents)} previstos`}
    </p>
  );
}

/** Onde o "Novo horário" começa: o primeiro espaço livre do dia. */
function firstFree({ columns, hours }: DayLayout, date: LocalDate, minute: number): Slot {
  const [first] = columns
    .flatMap(({ professional, free }) =>
      free.map(({ startsAt }) => ({ date, startsAt, professionalId: professional.id })),
    )
    .toSorted((a, b) => a.startsAt - b.startsAt);
  return (
    first ?? {
      date,
      startsAt: Math.max(hours.startsAt, roundUpToSlot(minute)),
      professionalId: columns[0]?.professional.id ?? '',
    }
  );
}
