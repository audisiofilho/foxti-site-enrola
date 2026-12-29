// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useId } from 'react';
import { HAIR_LENGTHS, type HairLength } from '../../domain/hair';
import { LENGTH_NAMES, capitalize } from '../../text/words';
import styles from './length-choice.module.css';

interface LengthChoiceProps {
  length: HairLength;
  onChange: (length: HairLength) => void;
}

export function LengthChoice({ length, onChange }: LengthChoiceProps) {
  const name = useId();
  return (
    <fieldset className={styles.choice}>
      <legend className="visually-hidden">Comprimento do seu cabelo</legend>
      {HAIR_LENGTHS.map((option) => (
        <label key={option} className={styles.option}>
          <input
            type="radio"
            name={name}
            value={option}
            checked={option === length}
            onChange={() => onChange(option)}
          />
          <span>{capitalize(LENGTH_NAMES[option])}</span>
        </label>
      ))}
    </fieldset>
  );
}
