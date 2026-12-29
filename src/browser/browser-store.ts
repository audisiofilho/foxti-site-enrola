// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

export type TextStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export type StorageEvents = Pick<Window, 'addEventListener' | 'removeEventListener'>;

/** Guarda um valor no navegador e avisa quem está ouvindo, nesta aba e nas outras. */
export class BrowserStore<Value> {
  readonly #storage: TextStorage;
  readonly #events: StorageEvents;
  readonly #key: string;
  readonly #listeners = new Set<() => void>();
  /** O último valor escrito, para continuar funcionando se o navegador recusar guardar. */
  #fallback: string | null = null;
  #parsed: { text: string; value: Value } | null = null;

  constructor(storage: TextStorage, events: StorageEvents, key: string) {
    this.#storage = storage;
    this.#events = events;
    this.#key = key;
  }

  read(): Value | null {
    const text = this.#readText();
    if (text === null) return null;
    if (this.#parsed?.text === text) return this.#parsed.value;
    try {
      this.#parsed = { text, value: JSON.parse(text) as Value };
      return this.#parsed.value;
    } catch {
      return null;
    }
  }

  write(value: Value): void {
    this.#fallback = JSON.stringify(value);
    try {
      this.#storage.setItem(this.#key, this.#fallback);
    } catch {
      // Sem espaço ou com armazenamento bloqueado, a demonstração segue só na memória da aba.
    }
    this.#notify();
  }

  subscribe(listener: () => void): () => void {
    if (this.#listeners.size === 0) this.#events.addEventListener('storage', this.#onOtherTab);
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
      if (this.#listeners.size === 0) this.#events.removeEventListener('storage', this.#onOtherTab);
    };
  }

  #readText(): string | null {
    try {
      return this.#storage.getItem(this.#key) ?? this.#fallback;
    } catch {
      return this.#fallback;
    }
  }

  readonly #onOtherTab = (event: StorageEvent) => {
    if (event.key === this.#key) this.#notify();
  };

  #notify(): void {
    for (const listener of this.#listeners) listener();
  }
}

/** Abre uma gaveta no navegador. Com o armazenamento bloqueado, ela vale só enquanto a aba vive. */
export function openStore<Value>(key: string): BrowserStore<Value> {
  return new BrowserStore<Value>(browserStorage(), window, key);
}

function browserStorage(): TextStorage {
  try {
    return window.localStorage;
  } catch {
    return { getItem: () => null, setItem: () => undefined, removeItem: () => undefined };
  }
}
