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
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    const refresh = () => {
      salon.loadCatalog().then(setCatalog, () => setHasFailed(true));
    };
    refresh();
    return salon.subscribe(refresh);
  }, [salon]);

  if (!catalog && hasFailed) {
    return <p>Não deu para abrir o salão. Confira a internet e abra a página de novo.</p>;
  }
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

/** Segura as telas até o catálogo chegar. Na demonstração, ele já está aqui. */
export function CatalogGate({ children }: { children: ReactNode }) {
  return use(CatalogContext) && children;
}

export function useCatalog(): Catalog {
  const catalog = use(CatalogContext);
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
