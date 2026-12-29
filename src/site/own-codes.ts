// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useSyncExternalStore } from 'react';
import { openStore, type BrowserStore } from '../browser/browser-store';

const STORAGE_KEY = 'enrola:meus-codigos';
const CODES_KEPT = 5;
const NO_CODES: readonly string[] = [];

let store: BrowserStore<readonly string[]> | null = null;
const openCodes = () => (store ??= openStore<readonly string[]>(STORAGE_KEY));

/** Guarda o código neste aparelho, para "Meu horário" abrir sem ninguém precisar digitar. */
export function rememberCode(code: string): void {
  const others = (openCodes().read() ?? NO_CODES).filter((other) => other !== code);
  openCodes().write([code, ...others].slice(0, CODES_KEPT));
}

const subscribe = (onChange: () => void) => openCodes().subscribe(onChange);
const readCodes = () => openCodes().read() ?? NO_CODES;
const readNothing = () => NO_CODES;

export function useOwnCodes(): readonly string[] {
  return useSyncExternalStore(subscribe, readCodes, readNothing);
}
