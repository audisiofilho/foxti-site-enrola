// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { ButtonLink } from '../ui/button';
import styles from './not-found-page.module.css';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

export function NotFoundPage() {
  return (
    <>
      <SiteHeader />
      <main className={styles.page}>
        <h1>Aqui a gente enrolou</h1>
        <p>Essa página não existe ou mudou de lugar.</p>
        <ButtonLink href="/">Ir para o início</ButtonLink>
      </main>
      <SiteFooter />
    </>
  );
}
