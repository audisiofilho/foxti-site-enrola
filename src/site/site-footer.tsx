// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { Link } from 'wouter';
import { Logo } from '../ui/logo';
import { useHairChoice } from './hair-choice';
import styles from './site-footer.module.css';

const FOXTI_SITE = 'https://foxtisolucoes.vercel.app';

export function SiteFooter() {
  const { hair } = useHairChoice();
  return (
    <footer className={styles.footer}>
      <div className={styles.salon}>
        <Logo type={hair.type} tailLength={150} className={styles.logo} />
        <nav className={styles.links} aria-label="Rodapé">
          <Link href="/marcar">Marcar horário</Link>
          <Link href="/meu-horario">Meu horário</Link>
          <Link href="/lista-de-espera">Lista de espera</Link>
          <Link href="/painel">Painel da equipe</Link>
        </nav>
      </div>
      <div className={styles.credit}>
        <img src={`${import.meta.env.BASE_URL}foxti-simbolo.svg`} alt="" width={30} height={32} />
        <p>
          Projeto de demonstração da <a href={FOXTI_SITE}>FoxTI</a>. O salão, as pessoas, o endereço
          e os preços são inventados.
          <br />© 2026 FoxTI. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  );
}
