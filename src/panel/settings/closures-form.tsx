// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState, type SubmitEvent } from 'react';
import { closureOn } from '../../domain/holidays';
import { isLocalDate } from '../../domain/salon-time';
import { useSalon } from '../../react/salon-context';
import { formatDay } from '../../text/when';
import { capitalize } from '../../text/words';
import { Button } from '../../ui/button';
import { TextField } from '../../ui/field';
import { useNotifier } from '../notifier';
import { usePanel } from '../panel-data';
import styles from './settings-page.module.css';

/** Recesso e feriado da cidade. Domingo e feriado nacional já são fechados pela regra. */
export function ClosuresForm() {
  const { now, catalog } = usePanel();
  const { staff } = useSalon();
  const { run } = useNotifier();
  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');
  const upcoming = catalog.closures.filter((closure) => closure.date >= now.date);
  const known = isLocalDate(date) ? closureOn(date, catalog.closures) : null;

  const add = async (event: SubmitEvent) => {
    event.preventDefault();
    if (!isLocalDate(date) || known) return;
    const closure = { date, reason: reason.trim() || 'Recesso' };
    const closures = [...catalog.closures, closure].toSorted((a, b) =>
      a.date.localeCompare(b.date),
    );
    if (await run(staff.saveClosures(closures), `Fechado em ${formatDay(date)}.`)) {
      setDate('');
      setReason('');
    }
  };
  const remove = (removed: string) =>
    run(
      staff.saveClosures(catalog.closures.filter((closure) => closure.date !== removed)),
      'O salão voltou a abrir nesse dia.',
    );

  return (
    <form className={styles.form} style={{ padding: 0 }} onSubmit={(event) => void add(event)}>
      <div>
        <h3>Dias em que o salão não abre</h3>
        <p className={styles.hint}>
          Domingos, feriados nacionais e 25 de março (Data Magna do Ceará) já ficam fechados. Ponha
          aqui o feriado da cidade e o recesso.
        </p>
      </div>
      {upcoming.length > 0 && (
        <ul className={styles.closures}>
          {upcoming.map((closure) => (
            <li key={closure.date}>
              <span>
                <strong>{capitalize(formatDay(closure.date))}</strong>, {closure.reason}
              </span>
              <Button look="quiet" size="small" onClick={() => void remove(closure.date)}>
                Voltar a abrir
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className={styles.fields}>
        <TextField
          label="Dia"
          type="date"
          min={now.date}
          required
          value={date}
          problem={known ? `Já é fechado: ${known.reason}.` : undefined}
          onChange={({ target }) => setDate(target.value)}
        />
        <TextField
          label="Motivo"
          placeholder="São José, recesso"
          maxLength={40}
          value={reason}
          onChange={({ target }) => setReason(target.value)}
        />
      </div>
      <Button type="submit" look="outline">
        Fechar nesse dia
      </Button>
    </form>
  );
}
