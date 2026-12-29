// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { createContext, use, useMemo, type ReactNode } from 'react';
import type { Catalog } from '../domain/catalog';
import { findOpenings, matchOpening, type Opening, type WaitlistMatch } from '../domain/openings';
import { busyPeriods, type SalonRecords } from '../domain/records';
import { addDays, type SalonMoment } from '../domain/salon-time';
import { useCatalog, useNow, useSalonData } from '../react/salon-context';
import { explain } from '../text/problems';
import styles from './panel-data.module.css';

const DAYS_OF_HISTORY = 90;

/** Um espaço que vagou, com quem da lista de espera cabe nele. */
export interface OpeningWithMatches {
  opening: Opening;
  matches: readonly WaitlistMatch[];
}

export interface PanelData {
  now: SalonMoment;
  catalog: Catalog;
  records: SalonRecords;
  openings: readonly OpeningWithMatches[];
}

const PanelContext = createContext<PanelData | null>(null);

/** Carrega uma vez o que todas as telas do painel usam, e recarrega quando algo muda. */
export function PanelDataProvider({ children }: { children: ReactNode }) {
  const catalog = useCatalog();
  const now = useNow();
  const today = now?.date;
  const { maxDaysAhead } = catalog.policy;
  const loaded = useSalonData(
    ({ staff }) =>
      today
        ? staff.loadRecords({
            from: addDays(today, -DAYS_OF_HISTORY),
            to: addDays(today, maxDaysAhead),
          })
        : Promise.resolve(null),
    [today, maxDaysAhead],
  );
  const records = loaded.status === 'ready' ? loaded.data : null;

  const data = useMemo((): PanelData | null => {
    if (!now || !records) return null;
    const occupancy = { busy: busyPeriods(records), closures: catalog.closures };
    const openings = findOpenings(records.appointments, catalog, occupancy, now).map((opening) => ({
      opening,
      matches: matchOpening(opening, records.waitlist, catalog, now),
    }));
    return { now, catalog, records, openings };
  }, [now, records, catalog]);

  if (loaded.status === 'failed') return <p className={styles.notice}>{explain(loaded.error)}</p>;
  if (!data) return <p className={styles.notice}>Abrindo a agenda…</p>;
  return <PanelContext value={data}>{children}</PanelContext>;
}

export function usePanel(): PanelData {
  const data = use(PanelContext);
  if (!data) throw new Error('Esta tela precisa estar dentro do painel.');
  return data;
}
