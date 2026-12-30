// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useRef, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { nextOpenDay } from '../domain/holidays';
import { useSalon } from '../react/salon-context';
import { formatTime, weekdayName } from '../text/when';
import { Dialog } from '../ui/dialog';
import { Icon, type IconName } from '../ui/icon';
import { Logo } from '../ui/logo';
import { useNotifier } from './notifier';
import { usePanel } from './panel-data';
import styles from './panel-layout.module.css';

interface PanelPage {
  path: string;
  label: string;
  icon: IconName;
}

const DAILY_PAGES: readonly PanelPage[] = [
  { path: '/painel', label: 'Agenda', icon: 'agenda' },
  { path: '/painel/lembretes', label: 'Lembretes', icon: 'bell' },
  { path: '/painel/encaixes', label: 'Encaixes', icon: 'puzzle' },
  { path: '/painel/clientes', label: 'Clientes', icon: 'people' },
];
const OCCASIONAL_PAGES: readonly PanelPage[] = [
  { path: '/painel/salao', label: 'Serviços e equipe', icon: 'scissors' },
  { path: '/painel/numeros', label: 'Números', icon: 'chart' },
];

/** A moldura do painel: menu do lado no computador, barra embaixo no celular. */
export function PanelLayout({ children }: { children: ReactNode }) {
  const { demo } = useSalon();
  const { now } = usePanel();
  const moreRef = useRef<HTMLDialogElement>(null);
  const pending = usePendingCounts();
  const [path] = useLocation();
  const isInMore = OCCASIONAL_PAGES.some((page) => page.path === path);

  return (
    <div className={styles.layout}>
      {demo && (
        <p className={styles.demo}>
          <span>
            Demonstração. No salão agora: {weekdayName(now.date)}, {formatTime(now.minute)}
          </span>
          <Link href="/">Voltar ao site</Link>
        </p>
      )}
      <nav className={styles.side} aria-label="Painel">
        <Link href="/painel" className={styles.brand} aria-label="Enrola, agenda">
          <Logo tailLength={34} />
        </Link>
        {[...DAILY_PAGES, ...OCCASIONAL_PAGES].map((page) => (
          <PageLink key={page.path} page={page} count={pending[page.path]} />
        ))}
        <div className={styles.sideEnd}>
          <RestartDemo />
          <SignOut />
        </div>
      </nav>
      <main className={styles.main}>{children}</main>
      <nav className={styles.bar} aria-label="Painel">
        {DAILY_PAGES.map((page) => (
          <PageLink key={page.path} page={page} count={pending[page.path]} />
        ))}
        <button
          type="button"
          className={styles.page}
          aria-current={isInMore ? 'page' : undefined}
          onClick={() => moreRef.current?.showModal()}
        >
          <Icon name="more" />
          <span>Mais</span>
        </button>
      </nav>
      <Dialog ref={moreRef} title="Mais">
        <div className={styles.more} onClick={() => moreRef.current?.close()}>
          {OCCASIONAL_PAGES.map(({ path: target, label, icon }) => (
            <Link key={target} href={target}>
              <Icon name={icon} /> {label}
            </Link>
          ))}
          <RestartDemo />
          <SignOut />
        </div>
      </Dialog>
    </div>
  );
}

function PageLink({ page, count = 0 }: { page: PanelPage; count?: number | undefined }) {
  const [path] = useLocation();
  return (
    <Link
      href={page.path}
      className={styles.page}
      aria-current={path === page.path ? 'page' : undefined}
    >
      <Icon name={page.icon} />
      <span>{page.label}</span>
      {count > 0 && <b aria-label={`${count} para resolver`}>{count}</b>}
    </Link>
  );
}

/** O que espera alguém da equipe em cada tela. */
function usePendingCounts(): Readonly<Record<string, number>> {
  const { now, catalog, records, openings } = usePanel();
  const nextDay = nextOpenDay(now.date, catalog.closures);
  const toRemind = records.appointments.filter(
    ({ date, status, remindedAt }) => date === nextDay && status === 'confirmed' && !remindedAt,
  );
  return {
    '/painel/lembretes': toRemind.length,
    '/painel/encaixes': openings.filter(({ matches }) => matches.length > 0).length,
  };
}

/** Sair não faz sentido na demonstração, onde não existe login. */
function SignOut() {
  const { demo, session } = useSalon();
  if (demo) return null;
  return (
    <button
      type="button"
      className={styles.restart}
      onClick={() => void session.signOut().then(() => window.location.reload())}
    >
      Sair do painel
    </button>
  );
}

function RestartDemo() {
  const { demo } = useSalon();
  const { run } = useNotifier();
  if (!demo) return null;
  return (
    <button
      type="button"
      className={styles.restart}
      onClick={() => void run(demo.restart(), 'Pronto. A demonstração voltou ao começo.')}
    >
      <Icon name="restart" size={20} /> Recomeçar a demonstração
    </button>
  );
}
