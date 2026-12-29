// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState, type SubmitEvent } from 'react';
import type { Service } from '../../domain/catalog';
import { HAIR_LENGTHS, type HairLength, type HairType } from '../../domain/hair';
import { quoteService } from '../../domain/quote';
import { useSalon } from '../../react/salon-context';
import { formatDuration } from '../../text/when';
import { LENGTH_NAMES, capitalize, formatPrice } from '../../text/words';
import { Button } from '../../ui/button';
import { TextField } from '../../ui/field';
import { useNotifier } from '../notifier';
import { NumberField } from './number-field';
import styles from './settings-page.module.css';

const LONGER_THAN_SHORT = ['medium', 'long', 'extraLong'] as const;
const PREVIEW_TYPES: readonly HairType[] = ['2A', '3B', '4C'];
const CENTS = 100;

/** Um serviço: tempo, preço e o que cada cabelo acrescenta, com a conta pronta embaixo. */
export function ServiceForm({ service }: { service: Service }) {
  const { staff } = useSalon();
  const { run } = useNotifier();
  const [draft, setDraft] = useState(service);
  const change = (changes: Partial<Service>) => setDraft((current) => ({ ...current, ...changes }));
  const shortest = quoteService(service, { type: '2A', length: 'short' });
  const longest = quoteService(service, { type: '4C', length: 'extraLong' });

  const save = (event: SubmitEvent) => {
    event.preventDefault();
    void run(staff.saveService(draft), `${draft.name}: guardado. O site já mostra assim.`);
  };

  return (
    <details className={styles.item} name="settings">
      <summary>
        <strong>{service.name}</strong>
        <small>
          {formatDuration(shortest.minutes)} a {formatDuration(longest.minutes)},{' '}
          {formatPrice(shortest.priceInCents)} a {formatPrice(longest.priceInCents)}
        </small>
        <em>{service.isActive ? 'Mudar' : 'Fora do site'}</em>
      </summary>
      <form className={styles.form} onSubmit={save}>
        <TextField
          label="Nome"
          required
          maxLength={40}
          value={draft.name}
          onChange={({ target }) => change({ name: target.value })}
        />
        <TextField
          label="O que é, em uma frase"
          maxLength={90}
          value={draft.summary}
          onChange={({ target }) => change({ summary: target.value })}
        />
        <fieldset>
          <legend>Tempo, em minutos</legend>
          <div className={styles.fields}>
            <NumberField
              label="Cabelo curto 2A"
              min={5}
              value={draft.baseMinutes}
              onChange={(baseMinutes) => change({ baseMinutes })}
            />
            {LONGER_THAN_SHORT.map((length) => (
              <NumberField
                key={length}
                label={`${capitalize(LENGTH_NAMES[length])}, mais`}
                value={draft.extraMinutesByLength[length]}
                onChange={(minutes) =>
                  change({
                    extraMinutesByLength: withLength(draft.extraMinutesByLength, length, minutes),
                  })
                }
              />
            ))}
            <NumberField
              label="Crespo 4C, mais"
              value={draft.extraMinutesAtTightestCurl}
              onChange={(extraMinutesAtTightestCurl) => change({ extraMinutesAtTightestCurl })}
            />
          </div>
          <p className={styles.hint}>
            O 2A não acrescenta nada e o 4C acrescenta tudo. Os outros ficam no meio do caminho.
          </p>
        </fieldset>
        <fieldset>
          <legend>Preço, em reais</legend>
          <div className={styles.fields}>
            <NumberField
              label="Curto"
              value={draft.basePriceInCents / CENTS}
              onChange={(price) => change({ basePriceInCents: Math.round(price * CENTS) })}
            />
            {LONGER_THAN_SHORT.map((length) => (
              <NumberField
                key={length}
                label={`${capitalize(LENGTH_NAMES[length])}, mais`}
                value={draft.extraPriceByLengthInCents[length] / CENTS}
                onChange={(price) =>
                  change({
                    extraPriceByLengthInCents: withLength(
                      draft.extraPriceByLengthInCents,
                      length,
                      Math.round(price * CENTS),
                    ),
                  })
                }
              />
            ))}
          </div>
          <p className={styles.hint}>O tipo de cabelo não muda o preço, só o tempo.</p>
        </fieldset>
        <Preview service={draft} />
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={draft.isActive}
            onChange={({ target }) => change({ isActive: target.checked })}
          />
          Aparece no site
        </label>
        <Button type="submit">Guardar</Button>
      </form>
    </details>
  );
}

function withLength(
  values: Record<HairLength, number>,
  length: HairLength,
  value: number,
): Record<HairLength, number> {
  return { ...values, [length]: value };
}

/** O que a cliente vai ver, antes de guardar. */
function Preview({ service }: { service: Service }) {
  return (
    <div>
      <h3>Como fica no site</h3>
      <table className={styles.preview}>
        <thead>
          <tr>
            <th scope="col">Cabelo</th>
            {HAIR_LENGTHS.map((length) => (
              <th key={length} scope="col">
                {capitalize(LENGTH_NAMES[length])}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PREVIEW_TYPES.map((type) => (
            <tr key={type}>
              <th scope="row">{type}</th>
              {HAIR_LENGTHS.map((length) => (
                <td key={length}>
                  {formatDuration(quoteService(service, { type, length }).minutes)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Preço</th>
            {HAIR_LENGTHS.map((length) => (
              <td key={length}>
                {formatPrice(quoteService(service, { type: '2A', length }).priceInCents)}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
