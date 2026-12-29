// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useCatalog } from '../../react/salon-context';
import { formatDuration } from '../../text/when';
import styles from './agreement-section.module.css';

/** As regras da casa, com os números que o salão define no painel. */
export function AgreementSection() {
  const { lateToleranceMinutes, changeDeadlineMinutes } = useCatalog().policy;
  const tolerance = spokenDuration(lateToleranceMinutes);
  const deadline = spokenDuration(changeDeadlineMinutes);
  return (
    <section className={styles.section} aria-labelledby="combinado-titulo">
      <h2 id="combinado-titulo">O combinado</h2>
      <dl className={styles.rules}>
        <div>
          <dt>Chegou na hora, sentou na hora</dt>
          <dd>
            A reserva já tem o tempo do seu cabelo. Ninguém espera a pessoa anterior terminar, e
            ninguém é atendido correndo.
          </dd>
        </div>
        <div>
          <dt>Atrasou até {tolerance}?</dt>
          <dd>A gente atende. Passou disso, o horário volta para a agenda.</dd>
        </div>
        <div>
          <dt>Precisa mudar o dia?</dt>
          <dd>
            Até {deadline} antes, você remarca ou cancela pelo site, com o código. Depois disso,
            fale com o salão.
          </dd>
        </div>
        <div>
          <dt>Paga no fim, no salão</dt>
          <dd>
            Pix, cartão ou dinheiro. O preço da marcação é o preço da conta, mesmo que a tabela mude
            até lá.
          </dd>
        </div>
      </dl>
    </section>
  );
}

/** "15 minutos", "12 horas": por extenso, porque aqui é frase e não etiqueta. */
function spokenDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} minutos`;
  if (minutes === 60) return '1 hora';
  return minutes % 60 === 0 ? `${minutes / 60} horas` : formatDuration(minutes);
}
