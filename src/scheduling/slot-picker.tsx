// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useMemo, useState, type ReactNode } from 'react';
import {
  dayStatus,
  findFirstSlot,
  findSlots,
  mainSlots,
  type Slot,
  type SlotSearch,
} from '../domain/availability';
import { addDays, eachDay, type LocalDate } from '../domain/salon-time';
import { formatDay } from '../text/when';
import { DayStrip } from './day-strip';
import styles from './slot-picker.module.css';
import { TimeChoice } from './time-choice';

/** A faixa de dias não precisa mostrar o ano inteiro, mesmo quando a recepção pode marcar nele. */
const MOST_DAYS_SHOWN = 60;

interface SlotPickerProps {
  /** Null enquanto a agenda carrega. */
  search: SlotSearch | null;
  selected: Slot | null;
  onSelect: (slot: Slot | null) => void;
  nameOf?: ((professionalId: string) => string) | undefined;
  /** Saída para quem escolheu um dia cheio. */
  whenFull?: ((date: LocalDate) => ReactNode) | undefined;
}

/** Dia e hora. Abre no primeiro dia em que o atendimento cabe. */
export function SlotPicker({ search, selected, onSelect, nameOf, whenFull }: SlotPickerProps) {
  const [chosenDate, setChosenDate] = useState<LocalDate | null>(selected?.date ?? null);
  const firstDate = useMemo(() => search && (findFirstSlot(search)?.date ?? null), [search]);
  const days = useMemo(() => {
    if (!search) return [];
    const lastDay = Math.min(search.rules.maxDaysAhead, MOST_DAYS_SHOWN);
    return eachDay(search.now.date, addDays(search.now.date, lastDay)).map((date) => ({
      date,
      status: dayStatus(date, search),
    }));
  }, [search]);

  if (!search) return <p className={styles.waiting}>Abrindo a agenda…</p>;

  const date = chosenDate ?? firstDate;
  const slots = date ? mainSlots(findSlots(date, search)) : [];
  const chooseDate = (next: LocalDate) => {
    setChosenDate(next);
    if (selected?.date !== next) onSelect(null);
  };

  return (
    <div className={styles.picker}>
      <DayStrip days={days} selected={date} onSelect={chooseDate} />
      {date && <p className={styles.date}>{formatDay(date)}</p>}
      {date && slots.length > 0 && (
        <TimeChoice slots={slots} selected={selected} onSelect={onSelect} nameOf={nameOf} />
      )}
      {date && slots.length === 0 && (
        <div className={styles.full}>
          <p>Nesse dia não sobrou um espaço em que o atendimento inteiro caiba.</p>
          {firstDate && firstDate !== date && (
            <button type="button" className={styles.jump} onClick={() => chooseDate(firstDate)}>
              Ir para {formatDay(firstDate)}, o primeiro dia livre
            </button>
          )}
          {whenFull?.(date)}
        </div>
      )}
    </div>
  );
}
