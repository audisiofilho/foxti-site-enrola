// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { ReactNode } from 'react';
import styles from './page-header.module.css';

/** Título de uma tela do painel, com uma frase que diz para que ela serve. */
export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className={styles.header}>
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </header>
  );
}

export function PanelPage({ children }: { children: ReactNode }) {
  return <div className={styles.page}>{children}</div>;
}
