// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { familyOf, type HairType } from '../../domain/hair';
import {
  FAMILY_NAMES,
  LENGTH_DESCRIPTIONS,
  LENGTH_NAMES,
  TYPE_DESCRIPTIONS,
  capitalize,
} from '../../text/words';
import { LengthChoice } from '../../ui/hair-control/length-choice';
import { TypeScale } from '../../ui/hair-control/type-scale';
import { useScaleDrag } from '../../ui/hair-control/use-scale-drag';
import { useHairChoice } from '../hair-choice';
import styles from './hair-step.module.css';
import { Step } from './step';

export function HairStep({ number }: { number: number }) {
  const { hair, chooseHair } = useHairChoice();
  const chooseType = (type: HairType) => chooseHair({ ...hair, type });
  const drag = useScaleDrag(hair.type, chooseType);
  return (
    <Step
      id="hair"
      number={number}
      title="Seu cabelo"
      hint="Arraste até parecer com o seu. É ele que diz quanto tempo reservar."
    >
      <div className={styles.controls}>
        <p>
          <strong>{hair.type}</strong> {FAMILY_NAMES[familyOf(hair.type)]},{' '}
          {TYPE_DESCRIPTIONS[hair.type]}
        </p>
        <TypeScale type={hair.type} onChange={chooseType} drag={drag} />
      </div>
      <div className={styles.controls}>
        <LengthChoice length={hair.length} onChange={(length) => chooseHair({ ...hair, length })} />
        <p className={styles.note}>
          {capitalize(LENGTH_NAMES[hair.length])}: {LENGTH_DESCRIPTIONS[hair.length]}, com o cacho
          esticado.
        </p>
      </div>
    </Step>
  );
}
