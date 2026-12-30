// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState, type SubmitEvent, type ReactNode } from 'react';
import { useSalon, useSalonData } from '../react/salon-context';
import { explain } from '../text/problems';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';
import { Logo } from '../ui/logo';
import styles from './staff-gate.module.css';

/** Só a equipe passa. Na demonstração, todo mundo é da equipe. */
export function StaffGate({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState(0);
  const loaded = useSalonData(({ session }) => session.isSignedIn(), [entries]);

  if (loaded.status === 'loading') return null;
  if (loaded.status === 'ready' && loaded.data) return children;
  return <SignInPage onSignedIn={() => setEntries((count) => count + 1)} />;
}

function SignInPage({ onSignedIn }: { onSignedIn: () => void }) {
  const { session } = useSalon();
  const [problem, setProblem] = useState<string>();
  const [isBusy, setIsBusy] = useState(false);

  const signIn = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(event.currentTarget));
    if (typeof email !== 'string' || typeof password !== 'string') return;
    setIsBusy(true);
    try {
      await session.signIn(email, password);
      onSignedIn();
    } catch (error) {
      setProblem(explain(error));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <main className={styles.page}>
      <Logo tailLength={34} />
      <h1>Painel da equipe</h1>
      <form onSubmit={(event) => void signIn(event)}>
        <TextField label="E-mail" name="email" type="email" autoComplete="username" required />
        <TextField
          label="Senha"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          problem={problem}
        />
        <Button type="submit" disabled={isBusy}>
          Entrar
        </Button>
      </form>
    </main>
  );
}
