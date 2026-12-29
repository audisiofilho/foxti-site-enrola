// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { ReactNode } from 'react';
import styles from './step.module.css';

interface StepProps {
  id: string;
  number: number;
  title: string;
  hint?: ReactNode;
  children: ReactNode;
}

/** Um passo da marcação. O número existe porque a ordem importa. */
export function Step({ id, number, title, hint, children }: StepProps) {
  return (
    <section className={styles.step} id={id} aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`} tabIndex={-1}>
        <span className={styles.number}>{number}</span> {title}
      </h2>
      {hint && <p className={styles.hint}>{hint}</p>}
      {children}
    </section>
  );
}
