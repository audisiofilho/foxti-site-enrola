// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { Appointment } from '../../domain/appointment';
import { findServices } from '../../domain/catalog';
import { rankServices } from '../../domain/metrics';
import { usePanel } from '../panel-data';
import styles from './numbers-page.module.css';
import { sized } from './occupancy-chart';

/** O que mais se pede, do mais ao menos. */
export function ServiceRanking({ appointments }: { appointments: readonly Appointment[] }) {
  const { catalog } = usePanel();
  const ranking = rankServices(appointments);
  const most = ranking[0]?.bookings ?? 0;
  return (
    <section className={styles.chart}>
      <h2>Serviços mais pedidos</h2>
      <p>Quantas vezes cada um foi marcado nos últimos 30 dias.</p>
      {ranking.length === 0 && <p>Ainda não há atendimento para contar.</p>}
      <ul className={styles.bars}>
        {ranking.map(({ serviceId, bookings }) => (
          <li key={serviceId}>
            <span className={styles.name}>
              {findServices(catalog, [serviceId]).map(({ name }) => name)}
            </span>
            <span className={styles.bar} style={sized(bookings / most)} />
            <strong>{bookings}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}
