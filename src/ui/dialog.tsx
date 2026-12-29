// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useEffect, useId, useRef, type ReactNode, type Ref } from 'react';
import styles from './dialog.module.css';
import { Icon } from './icon';

interface DialogProps {
  ref: Ref<HTMLDialogElement>;
  title: string;
  onClose?: () => void;
  children: ReactNode;
}

/** Janela do próprio navegador: prende o foco, fecha no Esc e no toque fora. */
export function Dialog({ ref, title, onClose, children }: DialogProps) {
  const titleId = useId();
  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <div className={styles.content}>
        <header>
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            aria-label="Fechar"
            onClick={(event) => event.currentTarget.closest('dialog')?.close()}
          >
            <Icon name="close" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

/** Uma janela que já nasce aberta. Some quando quem a criou para de desenhar. */
export function OpenDialog(props: Omit<DialogProps, 'ref'>) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return <Dialog ref={ref} {...props} />;
}
