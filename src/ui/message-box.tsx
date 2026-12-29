// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState } from 'react';
import { whatsAppLink } from '../text/messages';
import { Button, buttonClass } from './button';
import { Icon } from './icon';
import styles from './message-box.module.css';

interface MessageBoxProps {
  text: string;
  /** Null abre o WhatsApp sem destinatário, para a pessoa escolher. */
  phone: string | null;
  onOpen?: () => void;
}

/** Mostra a mensagem inteira antes de abrir o WhatsApp. */
export function MessageBox({ text, phone, onOpen }: MessageBoxProps) {
  const [isCopied, setIsCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setIsCopied(true);
  };
  return (
    <div className={styles.box}>
      <p className={styles.text}>{text}</p>
      <div className={styles.actions}>
        <a
          className={buttonClass({ look: 'solid', size: 'small' })}
          href={whatsAppLink(text, phone)}
          target="_blank"
          rel="noreferrer"
          onClick={onOpen}
        >
          <Icon name="message" size={20} /> Abrir no WhatsApp
        </a>
        <Button look="outline" size="small" onClick={() => void copy()}>
          <Icon name={isCopied ? 'check' : 'copy'} size={20} />
          {isCopied ? 'Copiado' : 'Copiar o texto'}
        </Button>
      </div>
    </div>
  );
}
