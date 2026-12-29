// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useMemo, useRef, useState } from 'react';
import { canClientChange, type ClientAppointment } from '../../domain/appointment';
import type { Slot } from '../../domain/availability';
import { findProfessional } from '../../domain/catalog';
import { durationOf } from '../../domain/interval';
import { useCatalog, useNow, useSalon } from '../../react/salon-context';
import { SlotPicker } from '../../scheduling/slot-picker';
import { useSlotSearch } from '../../scheduling/use-slot-search';
import { explain } from '../../text/problems';
import { SALON_PHONE } from '../../text/salon-info';
import { formatDuration, formatShortDay, formatTime } from '../../text/when';
import { Button, ButtonLink } from '../../ui/button';
import { Dialog } from '../../ui/dialog';
import { AppointmentTicket } from './appointment-ticket';
import styles from './own-appointment.module.css';

interface OwnAppointmentProps {
  appointment: ClientAppointment;
  onLeave: () => void;
}

/** O atendimento da pessoa, com o que ainda dá para fazer nele. */
export function OwnAppointment({ appointment, onLeave }: OwnAppointmentProps) {
  const salon = useSalon();
  const { policy } = useCatalog();
  const now = useNow();
  const cancelDialog = useRef<HTMLDialogElement>(null);
  const [isMoving, setIsMoving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const cancel = async () => {
    cancelDialog.current?.close();
    try {
      await salon.booking.cancel(appointment.code);
      setNotice('Cancelado. O horário já voltou para a agenda.');
    } catch (error) {
      setNotice(explain(error));
    }
  };
  const move = async (slot: Slot) => {
    try {
      const { date, startsAt } = await salon.booking.reschedule(appointment.code, slot);
      setNotice(`Remarcado para ${formatShortDay(date)}, às ${formatTime(startsAt)}.`);
      setIsMoving(false);
    } catch (error) {
      setNotice(explain(error));
    }
  };

  const canChange = now !== null && canClientChange(appointment, policy, now);
  return (
    <div className={styles.layout}>
      <AppointmentTicket appointment={appointment} />
      <div className={styles.actions}>
        {notice && (
          <p className={styles.notice} role="status">
            {notice}
          </p>
        )}
        {canChange && !isMoving && (
          <>
            <p>
              Você pode remarcar ou cancelar até {formatDuration(policy.changeDeadlineMinutes)}{' '}
              antes do horário.
            </p>
            <div className={styles.buttons}>
              <Button onClick={() => setIsMoving(true)}>Remarcar</Button>
              <Button look="outline" onClick={() => cancelDialog.current?.showModal()}>
                Cancelar o horário
              </Button>
            </div>
          </>
        )}
        {canChange && isMoving && (
          <NewTime
            appointment={appointment}
            onMove={(slot) => void move(slot)}
            onGiveUp={() => setIsMoving(false)}
          />
        )}
        {now && !canChange && <WhyNot appointment={appointment} />}
        <Button look="quiet" onClick={onLeave}>
          Ver outro código
        </Button>
      </div>
      <Dialog ref={cancelDialog} title="Cancelar este horário?">
        <p>Ele volta para a agenda na hora, e outra pessoa pode pegar. Não dá para desfazer.</p>
        <div className={styles.buttons}>
          <Button onClick={() => void cancel()}>Cancelar o horário</Button>
          <Button look="outline" onClick={() => cancelDialog.current?.close()}>
            Ficar com ele
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

interface NewTimeProps {
  appointment: ClientAppointment;
  onMove: (slot: Slot) => void;
  onGiveUp: () => void;
}

function NewTime({ appointment, onMove, onGiveUp }: NewTimeProps) {
  const catalog = useCatalog();
  const [slot, setSlot] = useState<Slot | null>(null);
  const { professionalId, date, startsAt, endsAt, serviceIds } = appointment;
  const moving = useMemo(
    () => ({ professionalId, date, startsAt, endsAt }),
    [professionalId, date, startsAt, endsAt],
  );
  const search = useSlotSearch({
    serviceIds,
    durationMinutes: durationOf(appointment),
    professionalId: null,
    moving,
  });
  return (
    <section className={styles.newTime}>
      <h2>Escolha o novo dia e a hora</h2>
      <SlotPicker
        search={search}
        selected={slot}
        onSelect={setSlot}
        nameOf={(id) => findProfessional(catalog, id).name}
      />
      <div className={styles.buttons}>
        <Button disabled={!slot} onClick={() => slot && onMove(slot)}>
          {slot
            ? `Remarcar para ${formatShortDay(slot.date)}, ${formatTime(slot.startsAt)}`
            : 'Escolha um horário'}
        </Button>
        <Button look="quiet" onClick={onGiveUp}>
          Deixar como está
        </Button>
      </div>
    </section>
  );
}

function WhyNot({ appointment }: { appointment: ClientAppointment }) {
  const { changeDeadlineMinutes } = useCatalog().policy;
  if (appointment.status === 'confirmed') {
    return (
      <p>
        Faltam menos de {formatDuration(changeDeadlineMinutes)} para o seu horário, então ele não
        muda mais pelo site. Fale com o salão: {SALON_PHONE}.
      </p>
    );
  }
  const reasons = {
    arrived: 'Você já chegou no salão. Bom atendimento!',
    inService: 'Seu atendimento está acontecendo agora.',
    done: 'Esse atendimento já aconteceu.',
    noShow: 'Esse horário passou sem você. Marque outro quando quiser.',
    cancelled: 'Esse horário foi cancelado.',
  };
  return (
    <>
      <p>{reasons[appointment.status]}</p>
      <ButtonLink href="/marcar">Marcar outro horário</ButtonLink>
    </>
  );
}
