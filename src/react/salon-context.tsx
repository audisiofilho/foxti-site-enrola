// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import {
  createContext,
  use,
  useEffect,
  useState,
  type DependencyList,
  type ReactNode,
} from 'react';
import type { Catalog } from '../domain/catalog';
import type { SalonMoment } from '../domain/salon-time';
import type { Salon } from '../salon/salon';

const CLOCK_REFRESH_MS = 20_000;

const SalonContext = createContext<Salon | null>(null);
const CatalogContext = createContext<Catalog | null>(null);

interface SalonProviderProps {
  salon: Salon;
  children: ReactNode;
}

/** Entrega o salão e o catálogo sempre atualizado para as telas. */
export function SalonProvider({ salon, children }: SalonProviderProps) {
  const [catalog, setCatalog] = useState(salon.initialCatalog);

  useEffect(() => {
    const refresh = () => void salon.loadCatalog().then(setCatalog);
    refresh();
    return salon.subscribe(refresh);
  }, [salon]);

  return (
    <SalonContext value={salon}>
      <CatalogContext value={catalog}>{children}</CatalogContext>
    </SalonContext>
  );
}

export function useSalon(): Salon {
  const salon = use(SalonContext);
  if (!salon) throw new Error('Esta tela precisa estar dentro de SalonProvider.');
  return salon;
}

/** Null só enquanto o salão de verdade ainda não respondeu. */
export function useCatalogIfReady(): Catalog | null {
  return use(CatalogContext);
}

export function useCatalog(): Catalog {
  const catalog = useCatalogIfReady();
  if (!catalog) throw new Error('Esta tela precisa esperar o catálogo carregar.');
  return catalog;
}

/** O relógio do salão, que anda sozinho. Null até a tela abrir no navegador. */
export function useNow(): SalonMoment | null {
  const salon = useSalon();
  const [now, setNow] = useState<SalonMoment | null>(null);

  useEffect(() => {
    const tick = () => setNow(salon.now());
    const first = setTimeout(tick);
    const timer = setInterval(tick, CLOCK_REFRESH_MS);
    const stopListening = salon.subscribe(tick);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      stopListening();
    };
  }, [salon]);

  return now;
}

export type Loaded<Data> =
  { status: 'loading' } | { status: 'ready'; data: Data } | { status: 'failed'; error: unknown };

/** Busca dados do salão e busca de novo quando algo muda, sem apagar o que já estava na tela. */
export function useSalonData<Data>(
  load: (salon: Salon) => Promise<Data>,
  dependencies: DependencyList,
): Loaded<Data> {
  const salon = useSalon();
  const [loaded, setLoaded] = useState<Loaded<Data>>({ status: 'loading' });

  useEffect(() => {
    let isCurrent = true;
    const refresh = () => {
      load(salon).then(
        (data) => isCurrent && setLoaded({ status: 'ready', data }),
        (error: unknown) => isCurrent && setLoaded({ status: 'failed', error }),
      );
    };
    refresh();
    const stopListening = salon.subscribe(refresh);
    return () => {
      isCurrent = false;
      stopListening();
    };
    // `load` muda a cada desenho da tela; quem chama diz do que a busca depende.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salon, ...dependencies]);

  return loaded;
}
