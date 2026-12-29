// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { Ref } from 'react';
import { findProfessional, findServices } from '../../domain/catalog';
import { familyOf, type HairLength, type HairType } from '../../domain/hair';
import { quoteServices } from '../../domain/quote';
import { useCatalog } from '../../react/salon-context';
import { useFirstSlot } from '../../scheduling/use-slot-search';
import { formatDuration, formatShortDay, formatTime } from '../../text/when';
import { FAMILY_NAMES, TYPE_DESCRIPTIONS } from '../../text/words';
import { BigPrice } from '../../ui/big-price';
import { ButtonLink } from '../../ui/button';
import { LengthChoice } from '../../ui/hair-control/length-choice';
import { TypeScale } from '../../ui/hair-control/type-scale';
import { useScaleDrag } from '../../ui/hair-control/use-scale-drag';
import { Strand } from '../../ui/strand';
import { useHairChoice } from '../hair-choice';
import styles from './hero.module.css';

const SHOWCASE_SERVICES = ['corte'];

/** Até onde a mecha vai na tela em cada comprimento. No muito longo, ela sai pela borda. */
const REACH_BY_LENGTH: Readonly<Record<HairLength, number>> = {
  short: 0.5,
  medium: 0.72,
  long: 0.92,
  extraLong: 1.2,
};

/** A primeira tela: o cacho é o controle, e o controle responde com tempo, preço e horário. */
export function Hero({ ctaRef }: { ctaRef: Ref<HTMLAnchorElement> }) {
  const catalog = useCatalog();
  const { hair, chooseHair } = useHairChoice();
  const chooseType = (type: HairType) => chooseHair({ ...hair, type });
  const drag = useScaleDrag(hair.type, chooseType);

  const services = findServices(catalog, SHOWCASE_SERVICES);
  const { minutes, priceInCents } = quoteServices(services, hair);
  const firstSlot = useFirstSlot({
    serviceIds: SHOWCASE_SERVICES,
    durationMinutes: minutes,
    professionalId: null,
  });

  return (
    <section className={styles.hero} aria-labelledby="abertura">
      <h1 id="abertura" className={styles.title}>
        <span>A gente só enrola o cabelo.</span> <span>O horário é na hora.</span>
      </h1>
      <div className={styles.pull} {...drag.onStrand}>
        <Strand
          position={drag.position}
          reach={REACH_BY_LENGTH[hair.length]}
          className={styles.strand}
        />
      </div>
      <div className={styles.panel}>
        <div className={styles.type} id="cabelo">
          <p>
            <strong>{hair.type}</strong> {FAMILY_NAMES[familyOf(hair.type)]},{' '}
            {TYPE_DESCRIPTIONS[hair.type]}
          </p>
          <TypeScale type={hair.type} onChange={chooseType} drag={drag} />
        </div>
        <div className={styles.length}>
          <LengthChoice
            length={hair.length}
            onChange={(length) => chooseHair({ ...hair, length })}
          />
        </div>
        <div className={styles.result}>
          <output className={styles.quote} htmlFor="cabelo">
            <span className={styles.service}>{services[0]?.name}</span>
            <span className={styles.number}>{formatDuration(minutes)}</span>
            <BigPrice cents={priceInCents} className={styles.number} />
          </output>
          <ButtonLink
            ref={ctaRef}
            href={`/marcar?servicos=${SHOWCASE_SERVICES.join(',')}`}
            className={styles.cta}
          >
            Marcar horário
          </ButtonLink>
          <p className={styles.slot}>
            {firstSlot
              ? `Primeiro horário em que cabe: ${formatShortDay(firstSlot.date)}, às ${formatTime(firstSlot.startsAt)}, com ${findProfessional(catalog, firstSlot.professionalId).name}.`
              : 'Escolha o seu cabelo e veja os horários em que o atendimento inteiro cabe.'}
          </p>
        </div>
      </div>
    </section>
  );
}
