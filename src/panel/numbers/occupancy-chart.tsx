// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { CSSProperties } from 'react';
import type { Appointment } from '../../domain/appointment';
import { workloadOf } from '../../domain/metrics';
import { busyPeriods } from '../../domain/records';
import type { LocalDate } from '../../domain/salon-time';
import { formatDuration } from '../../text/when';
import { usePanel } from '../panel-data';
import styles from './numbers-page.module.css';

interface OccupancyChartProps {
  week: readonly LocalDate[];
  appointments: readonly Appointment[];
}

/** Quanto da jornada de cada pessoa já tem gente marcada. */
export function OccupancyChart({ week, appointments }: OccupancyChartProps) {
  const { catalog, records } = usePanel();
  const occupancy = { busy: busyPeriods(records), closures: catalog.closures };
  return (
    <section className={styles.chart}>
      <h2>Ocupação da semana</h2>
      <p>Tempo com cliente, sobre o tempo de trabalho sem intervalo, folga e bloqueio.</p>
      <ul className={styles.bars}>
        {catalog.professionals
          .filter(({ isActive }) => isActive)
          .map((professional) => {
            const load = workloadOf(professional, week, appointments, occupancy);
            return (
              <li key={professional.id}>
                <span className={styles.name}>{professional.name}</span>
                <span className={styles.meter} style={sized(load.occupancy)} />
                <strong>{Math.round(load.occupancy * 100)}%</strong>
                <small>
                  {formatDuration(load.bookedMinutes)} de {formatDuration(load.availableMinutes)}
                </small>
              </li>
            );
          })}
      </ul>
    </section>
  );
}

export function sized(ratio: number): CSSProperties {
  return { '--size': `${Math.min(ratio, 1) * 100}%` } as CSSProperties;
}
