// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import styles from './choice-chips.module.css';

export interface ChipOption<Value extends string> {
  value: Value;
  title: string;
  detail?: string;
}

interface ChoiceChipsProps<Value extends string> {
  legend: string;
  options: readonly ChipOption<Value>[];
  chosen: readonly Value[];
  onChange: (chosen: Value[]) => void;
  /** Para muitas opções curtas, como os dias. */
  isDense?: boolean;
}

/** Várias opções curtas em que dá para marcar mais de uma. */
export function ChoiceChips<Value extends string>({
  legend,
  options,
  chosen,
  onChange,
  isDense = false,
}: ChoiceChipsProps<Value>) {
  const toggle = (value: Value) =>
    onChange(
      chosen.includes(value) ? chosen.filter((other) => other !== value) : [...chosen, value],
    );
  return (
    <fieldset className={styles.chips} data-dense={isDense}>
      <legend>{legend}</legend>
      <div>
        {options.map(({ value, title, detail }) => (
          <label key={value} className={styles.chip}>
            <input
              type="checkbox"
              checked={chosen.includes(value)}
              onChange={() => toggle(value)}
            />
            <span>{title}</span>
            {detail && <small>{detail}</small>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
