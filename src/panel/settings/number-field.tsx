// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { TextField } from '../../ui/field';

interface NumberFieldProps {
  label: string;
  value: number;
  min?: number;
  onChange: (value: number) => void;
}

export function NumberField({ label, value, min = 0, onChange }: NumberFieldProps) {
  return (
    <TextField
      label={label}
      type="number"
      inputMode="numeric"
      min={min}
      max={9999}
      required
      value={value}
      onChange={({ target }) => onChange(Math.max(0, target.valueAsNumber || 0))}
    />
  );
}
