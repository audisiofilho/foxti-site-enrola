// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { attendanceOf, recoveredByWaitlist, revenueOf } from '../../domain/metrics';
import { addDays, eachDay, mondayOf, within } from '../../domain/salon-time';
import { formatDayAndMonth } from '../../text/when';
import { countOf, formatPrice } from '../../text/words';
import { PageHeader, PanelPage } from '../page-header';
import { usePanel } from '../panel-data';
import styles from './numbers-page.module.css';
import { OccupancyChart } from './occupancy-chart';
import { RevenueChart } from './revenue-chart';
import { ServiceRanking } from './service-ranking';

const WORKING_WEEK_LENGTH = 6;
const RECENT_DAYS = 30;

/** Como vai a semana e como foi o mês, em poucos números. */
export function NumbersPage() {
  const { now, records } = usePanel();
  const monday = mondayOf(now.date);
  const week = eachDay(monday, addDays(monday, WORKING_WEEK_LENGTH - 1));
  const saturday = addDays(monday, WORKING_WEEK_LENGTH - 1);
  const ofWeek = within(records.appointments, { from: monday, to: saturday });
  const recent = within(records.appointments, {
    from: addDays(now.date, -RECENT_DAYS),
    to: now.date,
  });

  const { earnedInCents, bookedInCents } = revenueOf(ofWeek);
  const recovered = recoveredByWaitlist(recent);
  const { done, noShows, noShowRate } = attendanceOf(recent);

  return (
    <PanelPage>
      <PageHeader title="Números">
        Semana de {formatDayAndMonth(monday)} a {formatDayAndMonth(saturday)}, e os últimos{' '}
        {RECENT_DAYS} dias.
      </PageHeader>
      <dl className={styles.stats}>
        <div>
          <dt>Previsto da semana</dt>
          <dd>{formatPrice(earnedInCents + bookedInCents)}</dd>
          <dd className={styles.detail}>{formatPrice(earnedInCents)} já atendidos</dd>
        </div>
        <div>
          <dt>Voltou pela lista de espera</dt>
          <dd>{formatPrice(recovered.priceInCents)}</dd>
          <dd className={styles.detail}>
            {countOf(recovered.bookings, 'encaixe', 'encaixes')} em {RECENT_DAYS} dias
          </dd>
        </div>
        <div>
          <dt>Faltas</dt>
          <dd>{formatPercent(noShowRate)}</dd>
          <dd className={styles.detail}>
            {noShows} em {done + noShows} atendimentos, em {RECENT_DAYS} dias
          </dd>
        </div>
      </dl>
      <div className={styles.charts}>
        <OccupancyChart week={week} appointments={ofWeek} />
        <RevenueChart week={week} appointments={ofWeek} />
        <ServiceRanking appointments={recent} />
      </div>
    </PanelPage>
  );
}

function formatPercent(ratio: number): string {
  return ratio.toLocaleString('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
}
