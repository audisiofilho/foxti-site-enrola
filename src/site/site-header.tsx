// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { Link, useLocation } from 'wouter';
import { useSalon } from '../react/salon-context';
import { ButtonLink } from '../ui/button';
import { Logo } from '../ui/logo';
import { useHairChoice } from './hair-choice';
import { SectionLink } from './section-link';
import styles from './site-header.module.css';

const HOME_SECTIONS = [
  { section: 'servicos', label: 'Serviços' },
  { section: 'equipe', label: 'Quem atende' },
  { section: 'onde-fica', label: 'Onde fica' },
];

/** `ground` é a cor em que o cabeçalho se apoia: parede pintada na abertura, cal no resto do site. */
export function SiteHeader({ ground = 'plaster' }: { ground?: 'wall' | 'plaster' }) {
  const { demo } = useSalon();
  const { hair } = useHairChoice();
  const [path] = useLocation();
  return (
    <>
      {demo && (
        <p className={styles.demo}>
          <span>Salão de demonstração</span>
          <Link href="/painel">Ver o painel da equipe</Link>
        </p>
      )}
      <header className={`${styles.header} ${ground === 'wall' ? styles.onWall : ''}`}>
        <Link href="/" className={styles.home} aria-label="Enrola, página inicial">
          <Logo type={hair.type} className={styles.logo} />
        </Link>
        <nav className={styles.nav} aria-label="Site">
          {HOME_SECTIONS.map(({ section, label }) => (
            <SectionLink key={section} section={section} className={styles.section}>
              {label}
            </SectionLink>
          ))}
          <Link href="/meu-horario" className={styles.own}>
            Meu horário
          </Link>
          {path !== '/marcar' && (
            <ButtonLink href="/marcar" look="outline" size="small" className={styles.book}>
              Marcar horário
            </ButtonLink>
          )}
        </nav>
      </header>
    </>
  );
}
