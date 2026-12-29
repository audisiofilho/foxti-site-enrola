// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState, type SubmitEvent } from 'react';
import type { Slot } from '../../domain/availability';
import { SLOT_MINUTES } from '../../domain/quote';
import { useSalon } from '../../react/salon-context';
import { formatDuration, formatShortDay, formatTime } from '../../text/when';
import { capitalize } from '../../text/words';
import { Button } from '../../ui/button';
import { SelectField, TextField } from '../../ui/field';
import { useNotifier } from '../notifier';
import { usePanel } from '../panel-data';
import styles from './book-form.module.css';

const DURATIONS = [15, 30, 45, 60, 90, 120, 180, 240, 480];
const STARTS_AROUND = 8;

interface BlockFormProps {
  slot: Slot;
  onDone: () => void;
}

/** Fecha um pedaço da agenda de alguém: curso, consulta, folga. */
export function BlockForm({ slot, onDone }: BlockFormProps) {
  const { catalog } = usePanel();
  const { staff } = useSalon();
  const { run } = useNotifier();
  const [professionalId, setProfessionalId] = useState(slot.professionalId);
  const [startsAt, setStartsAt] = useState(slot.startsAt);
  const [minutes, setMinutes] = useState(60);
  const [reason, setReason] = useState('');
  const starts = Array.from(
    { length: STARTS_AROUND * 2 + 1 },
    (_, index) => slot.startsAt + (index - STARTS_AROUND) * SLOT_MINUTES,
  );

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    const wasDone = await run(
      staff.addBlock({
        professionalId,
        date: slot.date,
        startsAt,
        endsAt: startsAt + minutes,
        reason: reason.trim() || 'Bloqueado',
      }),
      'Bloqueado. O site já não oferece esse horário.',
    );
    if (wasDone) onDone();
  };

  return (
    <form className={styles.form} onSubmit={(event) => void submit(event)}>
      <p>
        {capitalize(formatShortDay(slot.date))}. Enquanto estiver bloqueado, o site não oferece esse
        horário.
      </p>
      <TextField
        label="Motivo"
        placeholder="Curso, consulta, folga"
        maxLength={40}
        value={reason}
        onChange={({ target }) => setReason(target.value)}
      />
      <div className={styles.when}>
        <SelectField
          label="De quem"
          value={professionalId}
          onChange={({ target }) => setProfessionalId(target.value)}
        >
          {catalog.professionals.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Começa"
          value={startsAt}
          onChange={({ target }) => setStartsAt(Number(target.value))}
        >
          {starts.map((minute) => (
            <option key={minute} value={minute}>
              {formatTime(minute)}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Dura"
          value={minutes}
          onChange={({ target }) => setMinutes(Number(target.value))}
        >
          {DURATIONS.map((duration) => (
            <option key={duration} value={duration}>
              {formatDuration(duration)}
            </option>
          ))}
        </SelectField>
      </div>
      <Button type="submit">Bloquear o horário</Button>
    </form>
  );
}
