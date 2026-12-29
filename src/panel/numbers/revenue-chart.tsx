// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { Appointment } from '../../domain/appointment';
import { closureOn } from '../../domain/holidays';
import { revenueOf } from '../../domain/metrics';
import type { LocalDate } from '../../domain/salon-time';
import { formatDay, formatDayAndMonth, shortWeekdayName } from '../../text/when';
import { capitalize, formatAmount, formatPrice } from '../../text/words';
import { usePanel } from '../panel-data';
import styles from './numbers-page.module.css';
import { sized } from './occupancy-chart';

interface RevenueChartProps {
  week: readonly LocalDate[];
  appointments: readonly Appointment[];
}

/** O dinheiro de cada dia, separado entre o que já foi atendido e o que ainda está marcado. */
export function RevenueChart({ week, appointments }: RevenueChartProps) {
  const { catalog } = usePanel();
  const days = week.map((date) => ({
    date,
    closure: closureOn(date, catalog.closures),
    ...revenueOf(appointments.filter((item) => item.date === date)),
  }));
  const highest = Math.max(1, ...days.map((day) => day.earnedInCents + day.bookedInCents));

  return (
    <section className={styles.chart}>
      <h2>Dinheiro por dia</h2>
      <ul className={styles.legend}>
        <li data-kind="earned">Já atendido</li>
        <li data-kind="booked">Ainda marcado</li>
      </ul>
      <ol className={styles.columns}>
        {days.map(({ date, closure, earnedInCents, bookedInCents }) => {
          const total = earnedInCents + bookedInCents;
          return (
            <li key={date}>
              <button
                type="button"
                aria-label={
                  closure
                    ? `${formatDay(date)}: fechado, ${closure.reason}`
                    : `${formatPrice(total)} em ${formatDay(date)}: ${formatPrice(earnedInCents)} já atendidos e ${formatPrice(bookedInCents)} ainda marcados`
                }
              >
                <span className={styles.total}>{total > 0 && formatAmount(total)}</span>
                <span className={styles.stack} style={sized(total / highest)}>
                  {bookedInCents > 0 && (
                    <span data-kind="booked" style={{ flexGrow: bookedInCents }} />
                  )}
                  {earnedInCents > 0 && (
                    <span data-kind="earned" style={{ flexGrow: earnedInCents }} />
                  )}
                </span>
                {!closure && (
                  <span className={styles.tip} aria-hidden="true">
                    {formatPrice(earnedInCents)} atendidos
                    <br />
                    {formatPrice(bookedInCents)} marcados
                  </span>
                )}
              </button>
              <span>{capitalize(shortWeekdayName(date))}</span>
              <small>{closure ? 'fechado' : formatDayAndMonth(date)}</small>
            </li>
          );
        })}
      </ol>
      <details className={styles.table}>
        <summary>Ver em tabela</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Dia</th>
              <th scope="col">Atendido</th>
              <th scope="col">Marcado</th>
            </tr>
          </thead>
          <tbody>
            {days.map(({ date, earnedInCents, bookedInCents }) => (
              <tr key={date}>
                <th scope="row">{capitalize(formatDay(date))}</th>
                <td>{formatPrice(earnedInCents)}</td>
                <td>{formatPrice(bookedInCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
