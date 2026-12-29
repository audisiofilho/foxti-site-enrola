// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useId, type ComponentProps, type ReactNode } from 'react';
import styles from './field.module.css';

interface FieldShellProps {
  label: string;
  hint?: ReactNode;
  /** O que está errado e como consertar. */
  problem?: string | undefined;
}

type TextFieldProps = FieldShellProps & ComponentProps<'input'>;

export function TextField({ label, hint, problem, ...input }: TextFieldProps) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} hint={hint} problem={problem}>
      <input id={id} {...describedBy(id, hint, problem)} {...input} />
    </FieldShell>
  );
}

type TextAreaProps = FieldShellProps & ComponentProps<'textarea'>;

export function TextArea({ label, hint, problem, ...textarea }: TextAreaProps) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} hint={hint} problem={problem}>
      <textarea id={id} rows={2} {...describedBy(id, hint, problem)} {...textarea} />
    </FieldShell>
  );
}

type SelectFieldProps = FieldShellProps & ComponentProps<'select'>;

export function SelectField({ label, hint, problem, ...select }: SelectFieldProps) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} hint={hint} problem={problem}>
      <select id={id} {...describedBy(id, hint, problem)} {...select} />
    </FieldShell>
  );
}

function FieldShell({
  id,
  label,
  hint,
  problem,
  children,
}: FieldShellProps & { id: string; children: ReactNode }) {
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      {children}
      {problem ? (
        <p id={`${id}-nota`} className={styles.problem} role="alert">
          {problem}
        </p>
      ) : (
        hint && (
          <p id={`${id}-nota`} className={styles.hint}>
            {hint}
          </p>
        )
      )}
    </div>
  );
}

function describedBy(id: string, hint: ReactNode, problem: string | undefined) {
  return {
    'aria-describedby': problem || hint ? `${id}-nota` : undefined,
    'aria-invalid': problem ? true : undefined,
  };
}
