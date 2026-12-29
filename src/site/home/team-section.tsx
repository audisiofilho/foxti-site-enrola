// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { CSSProperties } from 'react';
import { Link } from 'wouter';
import { familyOf } from '../../domain/hair';
import { useCatalog } from '../../react/salon-context';
import { describeWeek } from '../../text/when';
import { FAMILY_NAMES, capitalize } from '../../text/words';
import { TeamPortrait } from '../../ui/team-portrait';
import { useHairChoice } from '../hair-choice';
import styles from './team-section.module.css';

export function TeamSection() {
  const team = useCatalog().professionals.filter(({ isActive }) => isActive);
  const { hair } = useHairChoice();
  return (
    <section className={styles.section} id="equipe" aria-labelledby="equipe-titulo">
      <div className={styles.intro}>
        <h2 id="equipe-titulo">Quem atende, de costas</h2>
        <p>Aqui quem aparece é o cabelo. Cada pessoa da equipe cuida do próprio cacho.</p>
      </div>
      <TeamPortrait team={team} className={styles.portrait} />
      <ul className={styles.team} style={{ '--people': team.length } as CSSProperties}>
        {team.map(({ id, name, about, hair: own, week }) => (
          <li key={id}>
            <h3>{name}</h3>
            <p className={styles.hair}>
              {capitalize(FAMILY_NAMES[familyOf(own.type)])} {own.type}
              {familyOf(own.type) === familyOf(hair.type) && ', como o seu'}
            </p>
            <p>{about}</p>
            <p className={styles.days}>{capitalize(describeWeek(week))}.</p>
            <Link href={`/marcar?com=${id}`}>Marcar com {name}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
