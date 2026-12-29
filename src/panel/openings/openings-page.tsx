// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { findProfessional } from '../../domain/catalog';
import { durationOf } from '../../domain/interval';
import { findRecord } from '../../domain/records';
import { formatDay, formatDuration, formatSpan } from '../../text/when';
import { capitalize, countOf, joinWords } from '../../text/words';
import { PageHeader, PanelPage } from '../page-header';
import { usePanel, type OpeningWithMatches } from '../panel-data';
import { Candidate } from './candidate';
import styles from './openings-page.module.css';
import { WaitingLine } from './waiting-line';

/** Horário que vagou e quem da lista de espera cabe nele. É a tela que paga o sistema. */
export function OpeningsPage() {
  const { openings } = usePanel();
  // Primeiro o que dá para resolver agora.
  const [useful, empty] = [
    openings.filter(({ matches }) => matches.length > 0),
    openings.filter(({ matches }) => matches.length === 0),
  ];
  return (
    <PanelPage>
      <PageHeader title="Encaixes">
        Quando alguém cancela ou falta, o espaço aparece aqui com quem da lista de espera cabe nele,
        por ordem de chegada.
      </PageHeader>
      {openings.length === 0 && (
        <p className={styles.empty}>
          Nenhum horário vago por cancelamento. Cancele um atendimento na agenda para ver quem cabe
          no lugar.
        </p>
      )}
      {[...useful, ...empty].map((item) => (
        <OpeningCard
          key={`${item.opening.professionalId}/${item.opening.date}/${item.opening.startsAt}`}
          {...item}
        />
      ))}
      <WaitingLine />
    </PanelPage>
  );
}

function OpeningCard({ opening, matches }: OpeningWithMatches) {
  const { catalog, records } = usePanel();
  const { date, professionalId, releasedBy } = opening;
  const names = releasedBy.map(({ clientId }) => findRecord(records.clients, clientId).name);
  return (
    <section className={styles.opening} data-useful={matches.length > 0}>
      <header>
        <h2>
          {capitalize(formatDay(date))}, {formatSpan(opening)}
        </h2>
        <p>
          {formatDuration(durationOf(opening))} livres com{' '}
          {findProfessional(catalog, professionalId).name}. {joinWords(names)}{' '}
          {names.length === 1 ? 'saiu' : 'saíram'} da agenda.
        </p>
      </header>
      {matches.length > 0 ? (
        <>
          <p className={styles.count}>
            {countOf(matches.length, 'pessoa da lista cabe', 'pessoas da lista cabem')} aqui
          </p>
          <ol>
            {matches.map((match) => (
              <Candidate key={match.entry.id} match={match} />
            ))}
          </ol>
        </>
      ) : (
        <p className={styles.nobody}>
          Ninguém da lista cabe nesse espaço. Ele continua aberto no site.
        </p>
      )}
    </section>
  );
}
