// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState, type SubmitEvent } from 'react';
import {
  WORKING_DAYS,
  type Professional,
  type WorkShift,
  type WorkingDay,
} from '../../domain/catalog';
import { findRecord } from '../../domain/records';
import { appointmentsOutsideShift } from '../../domain/shift-conflicts';
import { useSalon } from '../../react/salon-context';
import { describeWeek, formatShortDay, formatTime } from '../../text/when';
import { capitalize, countOf, joinWords } from '../../text/words';
import { Button } from '../../ui/button';
import { ChoiceChips } from '../../ui/choice-chips';
import { TextField } from '../../ui/field';
import { useNotifier } from '../notifier';
import { usePanel } from '../panel-data';
import { ShiftFields } from './shift-fields';
import styles from './settings-page.module.css';

/** Quem atende: o que faz e em que dias. Avisa se a jornada nova deixa alguém de fora. */
export function ProfessionalForm({ professional }: { professional: Professional }) {
  const { now, catalog, records } = usePanel();
  const { staff } = useSalon();
  const { run } = useNotifier();
  const [draft, setDraft] = useState(professional);
  const change = (changes: Partial<Professional>) =>
    setDraft((current) => ({ ...current, ...changes }));
  const changeDay = (day: WorkingDay, shift: WorkShift | null) =>
    change({ week: { ...draft.week, [day]: shift } });

  const leftOut = appointmentsOutsideShift(draft, records.appointments, now);
  const save = (event: SubmitEvent) => {
    event.preventDefault();
    void run(staff.saveProfessional(draft), `${draft.name}: guardado. O site já mostra assim.`);
  };

  return (
    <details className={styles.item} name="settings">
      <summary>
        <strong>{professional.name}</strong>
        <small>{capitalize(describeWeek(professional.week))}</small>
        <em>{professional.isActive ? 'Mudar' : 'Fora do site'}</em>
      </summary>
      <form className={styles.form} onSubmit={save}>
        <TextField
          label="Nome"
          required
          maxLength={30}
          value={draft.name}
          onChange={({ target }) => change({ name: target.value })}
        />
        <TextField
          label="Como aparece no site"
          maxLength={90}
          value={draft.about}
          onChange={({ target }) => change({ about: target.value })}
        />
        <ChoiceChips
          legend="O que faz"
          options={catalog.services.map(({ id, name }) => ({ value: id, title: name }))}
          chosen={draft.serviceIds}
          onChange={(serviceIds) => change({ serviceIds })}
        />
        <fieldset>
          <legend>Jornada</legend>
          {WORKING_DAYS.map((day) => (
            <ShiftFields
              key={day}
              day={day}
              shift={draft.week[day]}
              onChange={(shift) => changeDay(day, shift)}
            />
          ))}
        </fieldset>
        {leftOut.length > 0 && (
          <p className={styles.warning}>
            {countOf(leftOut.length, 'pessoa marcada fica', 'pessoas marcadas ficam')} fora dessa
            jornada:{' '}
            {joinWords(
              leftOut
                .slice(0, 3)
                .map(
                  ({ clientId, date, startsAt }) =>
                    `${findRecord(records.clients, clientId).name} (${formatShortDay(date)}, ${formatTime(startsAt)})`,
                ),
            )}
            . Remarque pela agenda.
          </p>
        )}
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={draft.isActive}
            onChange={({ target }) => change({ isActive: target.checked })}
          />
          Recebe marcação pelo site
        </label>
        <Button type="submit">Guardar</Button>
      </form>
    </details>
  );
}
