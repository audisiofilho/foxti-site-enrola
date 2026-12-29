// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { momentAt } from '../domain/salon-time';
import { BrowserStore } from './demo/browser-store';
import { createDemoSalon } from './demo/demo-salon';
import type { DemoState } from './demo/demo-state';
import type { Salon } from './salon';

const DEMO_STORAGE_KEY = 'enrola:demonstracao';

/** Abre o salão que as telas vão usar. */
export function openSalon(): Salon {
  return createDemoSalon({
    store: new BrowserStore<DemoState>(window.localStorage, window, DEMO_STORAGE_KEY),
    readRealClock: () => momentAt(new Date()),
    createId: () => crypto.randomUUID(),
    random: () => Math.random(),
  });
}
