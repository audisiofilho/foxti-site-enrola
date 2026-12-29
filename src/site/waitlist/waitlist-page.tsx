// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState, type SubmitEvent } from 'react';
import { activeServices, findServices, professionalsWhoDo } from '../../domain/catalog';
import { contactProblems, type Contact } from '../../domain/client';
import { closureOn } from '../../domain/holidays';
import { quoteServices } from '../../domain/quote';
import { addDays, eachDay, isLocalDate, type LocalDate } from '../../domain/salon-time';
import { DAY_PERIODS, type DayPeriod } from '../../domain/waitlist';
import { useCatalog, useNow, useSalon } from '../../react/salon-context';
import { explain } from '../../text/problems';
import { formatDayAndMonth, formatDuration, shortWeekdayName } from '../../text/when';
import { PERIOD_NAMES, capitalize } from '../../text/words';
import { Button, ButtonLink } from '../../ui/button';
import { ChoiceChips } from '../../ui/choice-chips';
import { SelectField } from '../../ui/field';
import { ContactStep } from '../booking/contact-step';
import { HairStep } from '../booking/hair-step';
import { ServicesStep } from '../booking/services-step';
import { Step } from '../booking/step';
import { useHairChoice } from '../hair-choice';
import { SiteFooter } from '../site-footer';
import { SiteHeader } from '../site-header';
import styles from './waitlist-page.module.css';

const DAYS_OFFERED = 16;
const ANYONE = '';

const PERIOD_DETAILS: Readonly<Record<DayPeriod, string>> = {
  morning: 'até 12h',
  afternoon: '12h às 18h',
  evening: 'depois das 18h',
};

/** Quem não achou horário deixa os dias e os períodos que servem. */
export function WaitlistPage() {
  const [isDone, setIsDone] = useState(false);
  return (
    <>
      <SiteHeader />
      <main className={styles.page}>
        {isDone ? <OnTheList /> : <WaitlistForm onDone={() => setIsDone(true)} />}
      </main>
      <SiteFooter />
    </>
  );
}

function WaitlistForm({ onDone }: { onDone: () => void }) {
  const salon = useSalon();
  const catalog = useCatalog();
  const now = useNow();
  const { hair, chooseHair } = useHairChoice();
  const [asked] = useState(() => new URLSearchParams(window.location.search));
  const [serviceIds, setServiceIds] = useState<readonly string[]>(() => {
    const wanted = asked.get('servicos')?.split(',') ?? [];
    return activeServices(catalog).flatMap(({ id }) => (wanted.includes(id) ? [id] : []));
  });
  const [preferred, setPreferred] = useState(asked.get('com') ?? ANYONE);
  const [dates, setDates] = useState<LocalDate[]>(() => {
    const day = asked.get('dia') ?? '';
    return isLocalDate(day) ? [day] : [];
  });
  const [periods, setPeriods] = useState<DayPeriod[]>([]);
  const [contact, setContact] = useState<Contact>({ name: '', phone: '' });
  const [hasTried, setHasTried] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const able = professionalsWhoDo(catalog, serviceIds);
  const professionalId = able.find(({ id }) => id === preferred)?.id ?? null;
  const { minutes } = quoteServices(findServices(catalog, serviceIds), hair);
  const openDays = now
    ? eachDay(now.date, addDays(now.date, catalog.policy.maxDaysAhead))
        .filter((date) => !closureOn(date, catalog.closures))
        .slice(0, DAYS_OFFERED)
    : [];

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    setHasTried(true);
    chooseHair(hair);
    try {
      await salon.booking.joinWaitlist({
        contact,
        hair,
        serviceIds,
        professionalId,
        dates,
        periods,
      });
      onDone();
      window.scrollTo({ top: 0 });
    } catch (error) {
      setProblem(explain(error));
    }
  };

  return (
    <form className={styles.form} onSubmit={(event) => void submit(event)} noValidate>
      <h1>Lista de espera</h1>
      <p className={styles.intro}>
        Diga quando você pode. Se alguém cancelar, o salão chama quem cabe no horário, por ordem de
        chegada.
      </p>
      <HairStep number={1} />
      <ServicesStep number={2} hair={hair} chosen={serviceIds} onChange={setServiceIds} />
      <Step
        id="time"
        number={3}
        title="Quando e com quem"
        hint={
          minutes > 0 &&
          `Você precisa de um espaço de ${formatDuration(minutes)}. Quanto mais dias marcar, mais chance de aparecer.`
        }
      >
        <ChoiceChips
          legend="Dias que servem"
          isDense
          options={openDays.map((date) => ({
            value: date,
            title: capitalize(shortWeekdayName(date)),
            detail: formatDayAndMonth(date),
          }))}
          chosen={dates}
          onChange={setDates}
        />
        <ChoiceChips
          legend="Períodos que servem"
          options={DAY_PERIODS.map((period) => ({
            value: period,
            title: PERIOD_NAMES[period],
            detail: PERIOD_DETAILS[period],
          }))}
          chosen={periods}
          onChange={setPeriods}
        />
        <SelectField
          label="Com quem"
          value={professionalId ?? ANYONE}
          onChange={({ target }) => setPreferred(target.value)}
        >
          <option value={ANYONE}>Qualquer pessoa da equipe</option>
          {able.map(({ id, name }) => (
            <option key={id} value={id}>
              Só com {name}
            </option>
          ))}
        </SelectField>
      </Step>
      <ContactStep
        number={4}
        contact={contact}
        problems={hasTried ? contactProblems(contact) : []}
        onContact={setContact}
      />
      {problem && (
        <p className={styles.problem} role="alert">
          {problem}
        </p>
      )}
      <Button type="submit">Entrar na lista de espera</Button>
    </form>
  );
}

function OnTheList() {
  const { demo } = useSalon();
  return (
    <div className={styles.done}>
      <h1>Você está na lista</h1>
      <p className={styles.intro}>
        Quando abrir um espaço do tamanho certo, o salão chama você no WhatsApp. O horário só é seu
        depois que você responder.
      </p>
      {demo && (
        <p>
          Na demonstração, ninguém vai mandar mensagem. Mas dá para ver o seu pedido na tela de
          encaixes da equipe.
        </p>
      )}
      <div className={styles.buttons}>
        {demo && <ButtonLink href="/painel/encaixes">Ver os encaixes no painel</ButtonLink>}
        <ButtonLink href="/marcar" look="outline">
          Procurar outro horário
        </ButtonLink>
      </div>
    </div>
  );
}
