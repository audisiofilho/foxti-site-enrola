// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { WorkShift, WorkingDay } from '../../domain/catalog';
import type { MinuteOfDay } from '../../domain/salon-time';
import { formatTime, workingDayName } from '../../text/when';
import { capitalize } from '../../text/words';
import { SelectField } from '../../ui/field';
import styles from './settings-page.module.css';

const HALF_HOUR = 30;
const EARLIEST = 7 * 60;
const LATEST = 21 * 60;
const NO_BREAK = -1;
const USUAL_SHIFT: WorkShift = {
  startsAt: 9 * 60,
  endsAt: 18 * 60,
  lunch: { startsAt: 12 * 60, endsAt: 13 * 60 },
};

interface ShiftFieldsProps {
  day: WorkingDay;
  shift: WorkShift | null;
  onChange: (shift: WorkShift | null) => void;
}

/** Entrada, saída e intervalo de um dia. As opções só deixam montar uma jornada que faz sentido. */
export function ShiftFields({ day, shift, onChange }: ShiftFieldsProps) {
  const name = capitalize(workingDayName(day));
  return (
    <div className={styles.day}>
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={shift !== null}
          onChange={({ target }) => onChange(target.checked ? USUAL_SHIFT : null)}
        />
        {name}
      </label>
      {shift && (
        <>
          <TimeSelect
            label="Entra"
            value={shift.startsAt}
            from={EARLIEST}
            to={(shift.lunch?.startsAt ?? shift.endsAt) - HALF_HOUR}
            onChange={(startsAt) => onChange({ ...shift, startsAt })}
          />
          <TimeSelect
            label="Para"
            value={shift.lunch?.startsAt ?? NO_BREAK}
            from={shift.startsAt + HALF_HOUR}
            to={shift.endsAt - 2 * HALF_HOUR}
            canSkip
            onChange={(startsAt) =>
              onChange({
                ...shift,
                lunch:
                  startsAt === NO_BREAK
                    ? null
                    : { startsAt, endsAt: Math.min(startsAt + 60, shift.endsAt - HALF_HOUR) },
              })
            }
          />
          <TimeSelect
            label="Volta"
            value={shift.lunch?.endsAt ?? NO_BREAK}
            from={(shift.lunch?.startsAt ?? shift.startsAt) + HALF_HOUR}
            to={shift.endsAt - HALF_HOUR}
            isDisabled={!shift.lunch}
            onChange={(endsAt) =>
              shift.lunch && onChange({ ...shift, lunch: { ...shift.lunch, endsAt } })
            }
          />
          <TimeSelect
            label="Sai"
            value={shift.endsAt}
            from={(shift.lunch?.endsAt ?? shift.startsAt) + HALF_HOUR}
            to={LATEST}
            onChange={(endsAt) => onChange({ ...shift, endsAt })}
          />
        </>
      )}
    </div>
  );
}

interface TimeSelectProps {
  label: string;
  value: MinuteOfDay;
  from: MinuteOfDay;
  to: MinuteOfDay;
  canSkip?: boolean;
  isDisabled?: boolean;
  onChange: (minute: MinuteOfDay) => void;
}

function TimeSelect({
  label,
  value,
  from,
  to,
  canSkip = false,
  isDisabled = false,
  onChange,
}: TimeSelectProps) {
  const options = Array.from(
    { length: Math.max(0, (to - from) / HALF_HOUR + 1) },
    (_, index) => from + index * HALF_HOUR,
  );
  return (
    <SelectField
      label={label}
      value={value}
      disabled={isDisabled}
      onChange={({ target }) => onChange(Number(target.value))}
    >
      {(canSkip || isDisabled) && <option value={NO_BREAK}>Não</option>}
      {options.map((minute) => (
        <option key={minute} value={minute}>
          {formatTime(minute)}
        </option>
      ))}
    </SelectField>
  );
}
