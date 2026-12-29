// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { findProfessional } from '../../domain/catalog';
import { quoteService } from '../../domain/quote';
import { useCatalog } from '../../react/salon-context';
import { formatDuration, formatShortDay, formatTime } from '../../text/when';
import { capitalize, describeHair, formatPrice } from '../../text/words';
import { BigPrice } from '../../ui/big-price';
import { Button } from '../../ui/button';
import { CurlGlyph } from '../../ui/curl-glyph';
import { ProgressStrand } from '../../ui/progress-strand';
import { BOOKING_STEPS, type Booking, type BookingStep } from './booking-draft';
import styles from './booking-summary.module.css';

const MISSING_NAMES: Readonly<Record<BookingStep, string>> = {
  hair: 'Falta dizer como é o seu cabelo',
  services: 'Falta escolher o serviço',
  professional: 'Falta escolher com quem',
  time: 'Falta escolher o dia e a hora',
  contact: 'Falta o seu nome e o WhatsApp',
};

interface BookingSummaryProps {
  booking: Booking;
  isSending: boolean;
  problem: string | null;
}

/** O resumo que acompanha a página: rodapé fixo no celular, coluna ao lado no computador. */
export function BookingSummary({ booking, isSending, problem }: BookingSummaryProps) {
  const catalog = useCatalog();
  const { hair, services, quote, slot, missing } = booking;
  const [nextStep] = missing;
  const when = slot
    ? `${formatShortDay(slot.date)}, às ${formatTime(slot.startsAt)}, com ${findProfessional(catalog, slot.professionalId).name}`
    : null;

  return (
    <aside className={styles.summary} aria-label="Resumo da marcação">
      <ProgressStrand
        type={hair.type}
        done={BOOKING_STEPS.length - missing.length}
        total={BOOKING_STEPS.length}
        className={styles.progress}
      />
      <div className={styles.details}>
        <p className={styles.hair}>
          <CurlGlyph type={hair.type} /> {capitalize(describeHair(hair))}
        </p>
        {services.length > 0 && (
          <ul>
            {services.map((service) => {
              const own = quoteService(service, hair);
              return (
                <li key={service.id}>
                  <span>{service.name}</span>
                  <span>{formatDuration(own.minutes)}</span>
                  <span>{formatPrice(own.priceInCents)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className={styles.total} aria-live="polite">
        {services.length > 0 && (
          <p className={styles.numbers}>
            <strong>{formatDuration(quote.minutes)}</strong>
            <BigPrice cents={quote.priceInCents} />
          </p>
        )}
        <p className={problem ? styles.problem : undefined}>
          {problem ?? (when && nextStep === undefined ? capitalize(when) : null) ?? (
            <>
              {when && <span className={styles.when}>{capitalize(when)}. </span>}
              {nextStep && MISSING_NAMES[nextStep]}
            </>
          )}
        </p>
      </div>
      <Button type="submit" disabled={isSending} className={styles.action}>
        {nextStep ? 'Continuar' : isSending ? 'Marcando…' : 'Marcar horário'}
      </Button>
      <p className={styles.payment}>Nada é cobrado agora. Você paga no salão.</p>
    </aside>
  );
}
