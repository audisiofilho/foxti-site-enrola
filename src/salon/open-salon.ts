// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { momentAt } from '../domain/salon-time';
import { openStore } from '../browser/browser-store';
import { createDemoSalon } from './demo/demo-salon';
import type { DemoState } from './demo/demo-state';
import type { Salon } from './salon';

const DEMO_STORAGE_KEY = 'enrola:demonstracao';

const readRealClock = () => momentAt(new Date());

/** Abre o salão que as telas vão usar: o de verdade, se houver banco ligado, ou a demonstração. */
export async function openSalon(): Promise<Salon> {
  const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: anonKey } = import.meta.env;
  if (!url || !anonKey) return openDemo();

  const [{ connectSupabase }, { createLiveSalon }] = await Promise.all([
    import('./live/supabase-database'),
    import('./live/live-salon'),
  ]);
  return createLiveSalon(connectSupabase(url, anonKey), readRealClock);
}

function openDemo(): Salon {
  return createDemoSalon({
    store: openStore<DemoState>(DEMO_STORAGE_KEY),
    readRealClock,
    createId: () => crypto.randomUUID(),
    random: () => Math.random(),
  });
}
