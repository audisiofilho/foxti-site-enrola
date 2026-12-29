// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useId } from 'react';
import type { Slot } from '../domain/availability';
import { DAY_PERIODS, periodOf } from '../domain/waitlist';
import { formatTime } from '../text/when';
import { PERIOD_NAMES } from '../text/words';
import styles from './time-choice.module.css';

interface TimeChoiceProps {
  slots: readonly Slot[];
  selected: Slot | null;
  onSelect: (slot: Slot) => void;
  /** O nome de quem atende, quando a escolha é "quem estiver livre primeiro". */
  nameOf?: ((professionalId: string) => string) | undefined;
}

/** Os começos possíveis do dia, separados em manhã, tarde e noite. */
export function TimeChoice({ slots, selected, onSelect, nameOf }: TimeChoiceProps) {
  const name = useId();
  return (
    <div className={styles.periods}>
      {DAY_PERIODS.map((period) => {
        const inPeriod = slots.filter(({ startsAt }) => periodOf(startsAt) === period);
        if (inPeriod.length === 0) return null;
        return (
          <fieldset key={period}>
            <legend>{PERIOD_NAMES[period]}</legend>
            <div className={styles.times}>
              {inPeriod.map((slot) => (
                <label key={slot.startsAt} className={styles.time}>
                  <input
                    type="radio"
                    name={name}
                    checked={slot.startsAt === selected?.startsAt}
                    onChange={() => onSelect(slot)}
                  />
                  <span>{formatTime(slot.startsAt)}</span>
                  {nameOf && <small>{nameOf(slot.professionalId)}</small>}
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
