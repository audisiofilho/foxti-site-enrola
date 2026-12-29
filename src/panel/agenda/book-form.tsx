// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState, type SubmitEvent } from 'react';
import { STAFF_SLOT_RULES } from '../../domain/agenda';
import { findSlots, type Slot } from '../../domain/availability';
import { activeServices, findServices, professionalsWhoDo } from '../../domain/catalog';
import { contactProblems, type Contact } from '../../domain/client';
import { HAIR_LENGTHS, HAIR_TYPES, type HairProfile } from '../../domain/hair';
import { quoteServices } from '../../domain/quote';
import { busyPeriods } from '../../domain/records';
import { isLocalDate, type LocalDate } from '../../domain/salon-time';
import { useSalon } from '../../react/salon-context';
import { CONTACT_MESSAGES } from '../../text/problems';
import { formatDuration, formatTime } from '../../text/when';
import {
  FAMILY_NAMES,
  LENGTH_NAMES,
  capitalize,
  formatPhone,
  formatPhoneAsTyped,
  formatPrice,
} from '../../text/words';
import { familyOf } from '../../domain/hair';
import { Button } from '../../ui/button';
import { ChoiceChips } from '../../ui/choice-chips';
import { SelectField, TextField } from '../../ui/field';
import { useNotifier } from '../notifier';
import { usePanel } from '../panel-data';
import styles from './book-form.module.css';
import { ClientSearch } from './client-search';

interface BookFormProps {
  slot: Slot;
  onDone: () => void;
}

/** Marcar pela recepção: acha a ficha, escolhe o serviço e só oferece hora que cabe. */
export function BookForm({ slot, onDone }: BookFormProps) {
  const { now, catalog, records } = usePanel();
  const { staff } = useSalon();
  const { run } = useNotifier();
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [contact, setContact] = useState<Contact>({ name: '', phone: '' });
  const [hair, setHair] = useState<HairProfile>({ type: '3B', length: 'medium' });
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [professionalId, setProfessionalId] = useState(slot.professionalId);
  const [date, setDate] = useState<LocalDate>(slot.date);
  const [startsAt, setStartsAt] = useState(slot.startsAt);
  const [hasTried, setHasTried] = useState(false);

  const quote = quoteServices(findServices(catalog, serviceIds), hair);
  const able = professionalsWhoDo(catalog, serviceIds);
  const starts =
    serviceIds.length === 0
      ? []
      : findSlots(date, {
          professionals: able.filter(({ id }) => id === professionalId),
          busy: busyPeriods(records),
          closures: catalog.closures,
          rules: STAFF_SLOT_RULES,
          durationMinutes: quote.minutes,
          now,
        }).map((option) => option.startsAt);
  const fits = starts.includes(startsAt);
  const problems = hasTried ? contactProblems(contact) : [];

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    setHasTried(true);
    if (!fits || contactProblems(contact).length > 0) return;
    const wasDone = await run(
      staff.book({
        contact,
        hair,
        serviceIds,
        slot: { date, startsAt, professionalId },
        note: '',
      }),
      `Marcado: ${contact.name}, às ${formatTime(startsAt)}.`,
    );
    if (wasDone) onDone();
  };

  return (
    <form className={styles.form} onSubmit={(event) => void submit(event)} noValidate>
      <ClientSearch
        name={contact.name}
        problem={problems.includes('name') ? CONTACT_MESSAGES.name : undefined}
        chosenId={chosenId}
        onType={(name) => {
          setChosenId(null);
          setContact({ ...contact, name });
        }}
        onChoose={(client) => {
          setChosenId(client.id);
          setContact({ name: client.name, phone: formatPhone(client.phone) });
          setHair(client.hair);
        }}
      />
      <TextField
        label="WhatsApp"
        type="tel"
        value={contact.phone}
        problem={problems.includes('phone') ? CONTACT_MESSAGES.phone : undefined}
        onChange={({ target }) =>
          setContact({ ...contact, phone: formatPhoneAsTyped(target.value, contact.phone) })
        }
      />
      <div className={styles.pair}>
        <SelectField
          label="Cabelo"
          value={hair.type}
          onChange={({ target }) =>
            setHair({
              ...hair,
              type: HAIR_TYPES.find((type) => type === target.value) ?? hair.type,
            })
          }
        >
          {HAIR_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}, {FAMILY_NAMES[familyOf(type)]}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Comprimento"
          value={hair.length}
          onChange={({ target }) =>
            setHair({
              ...hair,
              length: HAIR_LENGTHS.find((length) => length === target.value) ?? hair.length,
            })
          }
        >
          {HAIR_LENGTHS.map((length) => (
            <option key={length} value={length}>
              {capitalize(LENGTH_NAMES[length])}
            </option>
          ))}
        </SelectField>
      </div>
      <ChoiceChips
        legend="Serviços"
        options={activeServices(catalog).map(({ id, name }) => ({ value: id, title: name }))}
        chosen={serviceIds}
        onChange={setServiceIds}
      />
      <div className={styles.when}>
        <SelectField
          label="Com quem"
          value={professionalId}
          problem={
            able.some(({ id }) => id === professionalId) ? undefined : 'Não faz esses serviços.'
          }
          onChange={({ target }) => setProfessionalId(target.value)}
        >
          {catalog.professionals.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Dia"
          type="date"
          min={now.date}
          value={date}
          onChange={({ target }) => isLocalDate(target.value) && setDate(target.value)}
        />
        <SelectField
          label="Hora"
          value={startsAt}
          disabled={starts.length === 0}
          onChange={({ target }) => setStartsAt(Number(target.value))}
        >
          {!fits && <option value={startsAt}>{formatTime(startsAt)}</option>}
          {starts.map((minute) => (
            <option key={minute} value={minute}>
              {formatTime(minute)}
            </option>
          ))}
        </SelectField>
      </div>
      {serviceIds.length > 0 && (
        <p className={fits ? styles.total : styles.problem} role="status">
          {fits
            ? `Leva ${formatDuration(quote.minutes)} e dá ${formatPrice(quote.priceInCents)}.`
            : `Precisa de ${formatDuration(quote.minutes)}, e não cabe às ${formatTime(startsAt)}. ${starts.length > 0 ? 'Escolha outra hora da lista.' : 'Escolha outro dia ou outra pessoa.'}`}
        </p>
      )}
      <Button type="submit" disabled={serviceIds.length === 0 || !fits}>
        Marcar às {formatTime(startsAt)}
      </Button>
    </form>
  );
}
