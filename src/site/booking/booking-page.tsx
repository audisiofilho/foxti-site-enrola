// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState, type SubmitEvent } from 'react';
import { Link, useLocation } from 'wouter';
import { findProfessional } from '../../domain/catalog';
import { contactProblems } from '../../domain/client';
import type { LocalDate } from '../../domain/salon-time';
import { useCatalog, useSalon } from '../../react/salon-context';
import { SlotPicker } from '../../scheduling/slot-picker';
import { explain } from '../../text/problems';
import { useHairChoice } from '../hair-choice';
import { rememberCode } from '../own-codes';
import { SiteHeader } from '../site-header';
import { useBookingDraft, type BookingStep } from './booking-draft';
import styles from './booking-page.module.css';
import { BookingSummary } from './booking-summary';
import { ContactStep } from './contact-step';
import { HairStep } from './hair-step';
import { ProfessionalStep } from './professional-step';
import { ServicesStep } from './services-step';
import { Step } from './step';

export function BookingPage() {
  const salon = useSalon();
  const catalog = useCatalog();
  const { hair, chooseHair } = useHairChoice();
  const { booking, change } = useBookingDraft();
  const [, navigate] = useLocation();
  const [hasTried, setHasTried] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const { serviceIds, professionalId, slot, contact, note, search, missing } = booking;

  const continueFrom = (step: BookingStep) => {
    // Seguir adiante sem mexer no controle é dizer "é esse mesmo".
    if (step === 'hair') chooseHair(hair);
    if (step === 'contact') setHasTried(true);
    goTo(step === 'hair' ? (missing[1] ?? step) : step);
  };

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    const [nextStep] = missing;
    if (nextStep || !slot) {
      continueFrom(nextStep ?? 'time');
      return;
    }

    setIsSending(true);
    setProblem(null);
    try {
      const { code } = await salon.booking.book({ contact, hair, serviceIds, slot, note });
      rememberCode(code);
      navigate(`/marcado?codigo=${code}`);
    } catch (error) {
      setProblem(explain(error));
      setIsSending(false);
    }
  };

  return (
    <>
      <SiteHeader />
      <main className={styles.page}>
        <form className={styles.form} onSubmit={(event) => void submit(event)} noValidate>
          <div className={styles.steps}>
            <h1>Marcar horário</h1>
            <HairStep number={1} />
            <ServicesStep
              number={2}
              hair={hair}
              chosen={serviceIds}
              onChange={(next) => change({ serviceIds: next })}
            />
            <ProfessionalStep
              booking={booking}
              onChange={(next) => change({ professionalId: next })}
            />
            <Step id="time" number={4} title="Dia e hora">
              {serviceIds.length > 0 ? (
                <SlotPicker
                  search={search}
                  selected={slot}
                  onSelect={(next) => {
                    setProblem(null);
                    change({ slot: next });
                  }}
                  nameOf={
                    professionalId === null ? (id) => findProfessional(catalog, id).name : undefined
                  }
                  whenFull={(date) => (
                    <Link href={waitlistAddress(date, serviceIds, professionalId)}>
                      Entrar na lista de espera desse dia
                    </Link>
                  )}
                />
              ) : (
                <p className={styles.waiting}>
                  Escolha o que você quer fazer e os horários aparecem aqui.
                </p>
              )}
            </Step>
            <ContactStep
              number={5}
              contact={contact}
              note={note}
              problems={hasTried ? contactProblems(contact) : []}
              onContact={(next) => change({ contact: next })}
              onNote={(next) => change({ note: next })}
            />
          </div>
          <BookingSummary booking={booking} isSending={isSending} problem={problem} />
        </form>
      </main>
    </>
  );
}

function goTo(step: BookingStep): void {
  const section = document.getElementById(step);
  section?.scrollIntoView();
  section?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
}

function waitlistAddress(
  date: LocalDate,
  serviceIds: readonly string[],
  professionalId: string | null,
): string {
  const query = new URLSearchParams({ servicos: serviceIds.join(','), dia: date });
  if (professionalId) query.set('com', professionalId);
  return `/lista-de-espera?${query.toString()}`;
}
