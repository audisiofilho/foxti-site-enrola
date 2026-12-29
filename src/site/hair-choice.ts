// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { openStore, type BrowserStore } from '../browser/browser-store';
import type { HairProfile } from '../domain/hair';

const STORAGE_KEY = 'enrola:cabelo';
const FIRST_SUGGESTION: HairProfile = { type: '3B', length: 'medium' };

let store: BrowserStore<HairProfile> | null = null;
const openHairStore = () => (store ??= openStore<HairProfile>(STORAGE_KEY));

const subscribe = (onChange: () => void) => openHairStore().subscribe(onChange);
const readChoice = () => openHairStore().read();
const readNothing = () => null;

export interface HairChoice {
  hair: HairProfile;
  /** Falso enquanto a tela só mostra uma sugestão. */
  isChosen: boolean;
  chooseHair: (hair: HairProfile) => void;
}

/** O cabelo de quem está no site. O que se escolhe na primeira tela segue até a marcação. */
export function useHairChoice(): HairChoice {
  const choice = useSyncExternalStore(subscribe, readChoice, readNothing);
  const chooseHair = useCallback((hair: HairProfile) => openHairStore().write(hair), []);
  return useMemo(
    () => ({ hair: choice ?? FIRST_SUGGESTION, isChosen: choice !== null, chooseHair }),
    [choice, chooseHair],
  );
}
