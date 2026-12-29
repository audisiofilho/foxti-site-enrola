// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState, type SubmitEvent } from 'react';
import { useSearchParams } from 'wouter';
import { isBookingCode, normalizeBookingCode } from '../../domain/booking-code';
import { useSalonData } from '../../react/salon-context';
import { explain } from '../../text/problems';
import { formatShortDay, formatTime } from '../../text/when';
import { capitalize, formatCode } from '../../text/words';
import { Button } from '../../ui/button';
import { TextField } from '../../ui/field';
import { useOwnCodes } from '../own-codes';
import { SiteFooter } from '../site-footer';
import { SiteHeader } from '../site-header';
import styles from './own-appointment-page.module.css';
import { OwnAppointment } from './own-appointment';

/** "Meu horário": achar pelo código, remarcar e cancelar. */
export function OwnAppointmentPage() {
  const [address, setAddress] = useSearchParams();
  const code = normalizeBookingCode(address.get('codigo') ?? '');
  const open = (next: string) => setAddress(next ? { codigo: next } : {});
  return (
    <>
      <SiteHeader />
      <main className={styles.page}>
        <h1>Meu horário</h1>
        {code ? (
          <FoundByCode key={code} code={code} onLeave={() => open('')} />
        ) : (
          <CodeSearch onSearch={open} />
        )}
      </main>
      <SiteFooter />
    </>
  );
}

function FoundByCode({ code, onLeave }: { code: string; onLeave: () => void }) {
  const found = useSalonData(({ booking }) => booking.findByCode(code), [code]);
  if (found.status === 'loading') return <p className={styles.waiting}>Procurando…</p>;
  if (found.status === 'failed') {
    return (
      <div className={styles.search}>
        <p role="alert">{explain(found.error)}</p>
        <Button onClick={onLeave}>Digitar outro código</Button>
      </div>
    );
  }
  return <OwnAppointment appointment={found.data} onLeave={onLeave} />;
}

function CodeSearch({ onSearch }: { onSearch: (code: string) => void }) {
  const [typed, setTyped] = useState('');
  const [problem, setProblem] = useState<string>();
  const ownCodes = useOwnCodes();

  const search = (event: SubmitEvent) => {
    event.preventDefault();
    const code = normalizeBookingCode(typed);
    if (isBookingCode(code)) onSearch(code);
    else setProblem('O código tem seis letras e números, como K7M 4XQ.');
  };

  return (
    <div className={styles.search}>
      <form onSubmit={search} noValidate>
        <TextField
          label="Código da marcação"
          hint="Apareceu quando você marcou. Está também no calendário e na mensagem que você salvou."
          problem={problem}
          value={typed}
          onChange={({ target }) => {
            setTyped(target.value);
            setProblem(undefined);
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
        />
        <Button type="submit">Achar o meu horário</Button>
      </form>
      {ownCodes.length > 0 && (
        <section>
          <h2>Marcados neste aparelho</h2>
          <ul className={styles.own}>
            {ownCodes.map((code) => (
              <OwnCode key={code} code={code} onOpen={() => onSearch(code)} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** Some da lista quando o salão não conhece mais o código. */
function OwnCode({ code, onOpen }: { code: string; onOpen: () => void }) {
  const found = useSalonData(({ booking }) => booking.findByCode(code), [code]);
  if (found.status !== 'ready') return null;
  const { date, startsAt, status } = found.data;
  return (
    <li>
      <button type="button" onClick={onOpen}>
        <strong>
          {capitalize(formatShortDay(date))}, às {formatTime(startsAt)}
        </strong>
        <span>{status === 'cancelled' ? 'Cancelado' : `Código ${formatCode(code)}`}</span>
      </button>
    </li>
  );
}
