// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { SalonPolicy } from '../../domain/catalog';
import { useSalon } from '../../react/salon-context';
import { formatDuration } from '../../text/when';
import { SelectField } from '../../ui/field';
import { useNotifier } from '../notifier';
import { usePanel } from '../panel-data';
import styles from './settings-page.module.css';

interface Rule {
  field: keyof SalonPolicy;
  label: string;
  hint: string;
  options: readonly number[];
  describe: (value: number) => string;
}

const inHours = (minutes: number) => (minutes === 0 ? 'Sem limite' : formatDuration(minutes));

const RULES: readonly Rule[] = [
  {
    field: 'bufferMinutes',
    label: 'Respiro entre atendimentos',
    hint: 'Para limpar e receber a próxima pessoa. Só vale para o site.',
    options: [0, 15, 30],
    describe: (value) => (value === 0 ? 'Nenhum' : formatDuration(value)),
  },
  {
    field: 'minNoticeMinutes',
    label: 'Antecedência para marcar',
    hint: 'Quanto antes a pessoa precisa marcar pelo site.',
    options: [0, 60, 120, 180, 360, 720, 1440],
    describe: inHours,
  },
  {
    field: 'maxDaysAhead',
    label: 'Agenda aberta até',
    hint: 'Quantos dias à frente aparecem no site.',
    options: [15, 30, 45, 60, 90],
    describe: (value) => `${value} dias`,
  },
  {
    field: 'changeDeadlineMinutes',
    label: 'Prazo para remarcar e cancelar',
    hint: 'Depois dele, a cliente precisa falar com o salão.',
    options: [0, 120, 180, 360, 720, 1440, 2880],
    describe: inHours,
  },
  {
    field: 'lateToleranceMinutes',
    label: 'Tolerância de atraso',
    hint: 'Passou disso, a agenda avisa.',
    options: [0, 5, 10, 15, 20, 30],
    describe: (value) => (value === 0 ? 'Nenhuma' : formatDuration(value)),
  },
];

/** As regras da casa. Cada escolha já vale, sem botão de guardar. */
export function PolicyForm() {
  const { policy } = usePanel().catalog;
  const { staff } = useSalon();
  const { run } = useNotifier();
  return (
    <div className={styles.fields}>
      {RULES.map(({ field, label, hint, options, describe }) => (
        <SelectField
          key={field}
          label={label}
          hint={hint}
          value={policy[field]}
          onChange={({ target }) =>
            void run(
              staff.savePolicy({ ...policy, [field]: Number(target.value) }),
              `${label}: ${describe(Number(target.value))}. Já está valendo.`,
            )
          }
        >
          {options.map((value) => (
            <option key={value} value={value}>
              {describe(value)}
            </option>
          ))}
        </SelectField>
      ))}
    </div>
  );
}
