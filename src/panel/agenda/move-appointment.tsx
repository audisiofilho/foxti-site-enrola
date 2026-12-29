// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useMemo, useState } from 'react';
import { STAFF_SLOT_RULES } from '../../domain/agenda';
import type { Appointment } from '../../domain/appointment';
import type { Slot } from '../../domain/availability';
import { findProfessional } from '../../domain/catalog';
import { durationOf } from '../../domain/interval';
import { useSalon } from '../../react/salon-context';
import { SlotPicker } from '../../scheduling/slot-picker';
import { useSlotSearch } from '../../scheduling/use-slot-search';
import { formatShortDay, formatTime } from '../../text/when';
import { Button } from '../../ui/button';
import { useNotifier } from '../notifier';
import { usePanel } from '../panel-data';
import styles from './appointment-dialog.module.css';

interface MoveAppointmentProps {
  appointment: Appointment;
  onDone: () => void;
  onGiveUp: () => void;
}

export function MoveAppointment({ appointment, onDone, onGiveUp }: MoveAppointmentProps) {
  const { catalog } = usePanel();
  const { staff } = useSalon();
  const { run } = useNotifier();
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
    rules: STAFF_SLOT_RULES,
  });

  const move = async (chosen: Slot) => {
    const when = `${formatShortDay(chosen.date)}, às ${formatTime(chosen.startsAt)}`;
    const wasDone = await run(
      staff.reschedule(appointment.id, chosen),
      `Remarcado para ${when}. Avise a cliente.`,
    );
    if (wasDone) onDone();
  };

  return (
    <>
      <SlotPicker
        search={search}
        selected={slot}
        onSelect={setSlot}
        nameOf={(id) => findProfessional(catalog, id).name}
      />
      <div className={styles.actions}>
        <Button disabled={!slot} onClick={() => slot && void move(slot)}>
          {slot
            ? `Remarcar para ${formatShortDay(slot.date)}, ${formatTime(slot.startsAt)}`
            : 'Escolha um horário'}
        </Button>
        <Button look="outline" onClick={onGiveUp}>
          Voltar
        </Button>
      </div>
    </>
  );
}
