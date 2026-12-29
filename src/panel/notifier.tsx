// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { explain } from '../text/problems';
import styles from './notifier.module.css';

const VISIBLE_MS = 6000;

interface Notice {
  text: string;
  isProblem: boolean;
}

export interface Notifier {
  tell: (text: string) => void;
  /** Faz a ação e conta o que aconteceu. Devolve se deu certo. */
  run: (action: Promise<unknown>, success?: string) => Promise<boolean>;
}

const NotifierContext = createContext<Notifier | null>(null);

/** Os avisos curtos do painel: o que mudou ou por que não mudou. */
export function NotifierProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  const tell = useCallback((text: string) => setNotice({ text, isProblem: false }), []);
  const run = useCallback(
    async (action: Promise<unknown>, success?: string) => {
      try {
        await action;
        if (success) tell(success);
        return true;
      } catch (error) {
        setNotice({ text: explain(error), isProblem: true });
        return false;
      }
    },
    [tell],
  );
  const notifier = useMemo(() => ({ tell, run }), [tell, run]);

  return (
    <NotifierContext value={notifier}>
      {children}
      <div className={styles.place} role="status">
        {notice && (
          <p className={styles.notice} data-problem={notice.isProblem}>
            {notice.text}
          </p>
        )}
      </div>
    </NotifierContext>
  );
}

export function useNotifier(): Notifier {
  const notifier = use(NotifierContext);
  if (!notifier) throw new Error('Esta tela precisa estar dentro do painel.');
  return notifier;
}
