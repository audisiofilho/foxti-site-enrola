// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { WORKING_DAYS, openingHours, type Catalog } from '../../domain/catalog';
import { closureOn } from '../../domain/holidays';
import { weekdayOf, type SalonMoment } from '../../domain/salon-time';
import { useCatalog, useNow } from '../../react/salon-context';
import { SALON_PHONE, SALON_STREET } from '../../text/salon-info';
import { formatSpan, formatTime, workingDayName } from '../../text/when';
import { capitalize } from '../../text/words';
import { useHairChoice } from '../hair-choice';
import { Facade } from './facade';
import styles from './place-section.module.css';

export function PlaceSection() {
  const catalog = useCatalog();
  const now = useNow();
  const { hair } = useHairChoice();
  return (
    <section className={styles.section} id="onde-fica" aria-labelledby="onde-fica-titulo">
      <div className={styles.info}>
        <div>
          <h2 id="onde-fica-titulo">Onde fica</h2>
          <address className={styles.address}>
            {SALON_STREET}
            <br />
            {SALON_PHONE}
          </address>
          <p>
            A duas quadras da praça da Matriz, do lado da sombra. Vindo da rodoviária, é uma reta
            só. Procure o fio que enrola.
          </p>
        </div>
        <div>
          <h3>{now ? describeNow(catalog, now) : 'Horário de funcionamento'}</h3>
          <table className={styles.hours}>
            <tbody>
              {WORKING_DAYS.map((day) => {
                const hours = openingHours(catalog.professionals, day);
                const isToday = now !== null && weekdayOf(now.date) === day;
                return (
                  <tr key={day} className={isToday ? styles.today : undefined}>
                    <th scope="row">{capitalize(workingDayName(day))}</th>
                    <td>{hours ? formatSpan(hours) : 'Fechado'}</td>
                  </tr>
                );
              })}
              <tr>
                <th scope="row">Domingo e feriado</th>
                <td>Fechado</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <Facade type={hair.type} />
    </section>
  );
}

function describeNow(catalog: Catalog, now: SalonMoment): string {
  const day = weekdayOf(now.date);
  const closure = closureOn(now.date, catalog.closures);
  if (closure || day === 'sunday') return 'Fechado agora';
  const hours = openingHours(catalog.professionals, day);
  if (!hours || now.minute >= hours.endsAt) return 'Fechado agora';
  if (now.minute < hours.startsAt) return `Abre hoje às ${formatTime(hours.startsAt)}`;
  return `Aberto agora, até as ${formatTime(hours.endsAt)}`;
}
