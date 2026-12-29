// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { activeServices } from '../../domain/catalog';
import type { HairProfile } from '../../domain/hair';
import { quoteService } from '../../domain/quote';
import { useCatalog } from '../../react/salon-context';
import { formatDuration } from '../../text/when';
import { formatPrice } from '../../text/words';
import { Icon } from '../../ui/icon';
import styles from './services-step.module.css';
import { Step } from './step';

interface ServicesStepProps {
  number: number;
  hair: HairProfile;
  chosen: readonly string[];
  onChange: (serviceIds: readonly string[]) => void;
}

export function ServicesStep({ number, hair, chosen, onChange }: ServicesStepProps) {
  const services = activeServices(useCatalog());
  const toggle = (id: string) =>
    onChange(chosen.includes(id) ? chosen.filter((other) => other !== id) : [...chosen, id]);
  return (
    <Step
      id="services"
      number={number}
      title="O que você quer fazer"
      hint="Pode escolher mais de um. O tempo e o preço somam."
    >
      <ul className={styles.list}>
        {services.map((service) => {
          const { minutes, priceInCents } = quoteService(service, hair);
          return (
            <li key={service.id}>
              <label className={styles.service}>
                <input
                  type="checkbox"
                  checked={chosen.includes(service.id)}
                  onChange={() => toggle(service.id)}
                />
                <span className={styles.box}>
                  <Icon name="check" size={20} />
                </span>
                <span className={styles.name}>{service.name}</span>
                <span className={styles.price}>{formatPrice(priceInCents)}</span>
                <span className={styles.summary}>{service.summary}</span>
                <span className={styles.time}>{formatDuration(minutes)}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </Step>
  );
}
