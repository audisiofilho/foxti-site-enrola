// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { Stamp } from '../../domain/agenda';
import type { Appointment } from '../../domain/appointment';
import { createBookingCode } from '../../domain/booking-code';
import type { Catalog } from '../../domain/catalog';
import type { SalonRecords } from '../../domain/records';
import type { SalonMoment } from '../../domain/salon-time';
import type { BrowserStore } from '../../browser/browser-store';
import { createDemoState, demoNow, resumeDemoState, type DemoState } from './demo-state';

export interface LedgerParts {
  store: BrowserStore<DemoState>;
  /** O relógio de verdade, já no fuso do salão. */
  readRealClock: () => SalonMoment;
  createId: () => string;
  random: () => number;
}

interface Booked {
  records: SalonRecords;
  appointment: Appointment;
}

/**
 * O caderno da demonstração. Cada mudança lê, aplica a regra e grava sem espera no meio, para outra
 * aba não entrar entre um passo e outro. Regra quebrada vira promessa recusada e nada é gravado.
 */
export class DemoLedger {
  readonly #parts: LedgerParts;
  #isOpen = false;

  constructor(parts: LedgerParts) {
    this.#parts = parts;
  }

  /** Montar um mês de agenda custa. Espera a primeira pergunta, que vem depois da primeira tela. */
  get state(): DemoState {
    const { store, readRealClock } = this.#parts;
    const saved = store.read();
    if (this.#isOpen && saved) return saved;
    this.#isOpen = true;
    const state = resumeDemoState(saved, readRealClock());
    store.write(state);
    return state;
  }

  now(): SalonMoment {
    return demoNow(this.state, this.#parts.readRealClock());
  }

  subscribe(onChange: () => void): () => void {
    return this.#parts.store.subscribe(onChange);
  }

  restart(): Promise<void> {
    const { store, readRealClock } = this.#parts;
    return settle(() => store.write(createDemoState(readRealClock())));
  }

  read<Result>(query: (state: DemoState) => Result): Promise<Result> {
    return settle(() => query(this.state));
  }

  change(
    apply: (records: SalonRecords, catalog: Catalog, stamp: Stamp) => SalonRecords,
  ): Promise<void> {
    return settle(() => {
      const { state } = this;
      const records = apply(state.records, state.catalog, this.#stamp());
      this.#parts.store.write({ ...state, records });
    });
  }

  book(
    apply: (records: SalonRecords, catalog: Catalog, stamp: Stamp) => Booked,
  ): Promise<Appointment> {
    return settle(() => {
      const { state } = this;
      const { records, appointment } = apply(state.records, state.catalog, this.#stamp());
      this.#parts.store.write({ ...state, records });
      return appointment;
    });
  }

  changeCatalog(apply: (catalog: Catalog) => Catalog): Promise<void> {
    return settle(() => {
      const { state } = this;
      this.#parts.store.write({ ...state, catalog: apply(state.catalog) });
    });
  }

  #stamp(): Stamp {
    const { createId, random } = this.#parts;
    return { id: createId(), code: createBookingCode(random), now: this.now() };
  }
}

/** Faz o trabalho agora e devolve como promessa, com o erro do lado certo. */
function settle<Result>(work: () => Result): Promise<Result> {
  return new Promise((resolve) => resolve(work()));
}
