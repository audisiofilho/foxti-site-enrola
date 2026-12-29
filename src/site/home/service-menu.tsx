// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useRef } from 'react';
import { Link } from 'wouter';
import { curlLine } from '../../curl/curl-path';
import { activeServices, type Service } from '../../domain/catalog';
import type { HairProfile } from '../../domain/hair';
import { quoteService } from '../../domain/quote';
import { useCatalog } from '../../react/salon-context';
import { formatDuration } from '../../text/when';
import { describeHair, formatPrice } from '../../text/words';
import { CurlGlyph } from '../../ui/curl-glyph';
import { useElementWidth } from '../../ui/use-element-width';
import { useHairChoice } from '../hair-choice';
import { SectionLink } from '../section-link';
import styles from './service-menu.module.css';

/** O cabelo que mais demora, para a régua ter sempre o mesmo tamanho. */
const LONGEST_HAIR: HairProfile = { type: '4C', length: 'extraLong' };
/** Espaço para o tempo escrito e para o "Marcar", na mesma linha da régua. */
const ROOM_FOR_LABELS = 140;
const PHONE_WIDTH = 350;
const RULER = { height: 22, curl: 6.5, stroke: 2 };

/** O cardápio do salão. O fio de cada serviço é a régua do tempo, no cacho de quem está olhando. */
export function ServiceMenu() {
  const services = activeServices(useCatalog());
  const { hair } = useHairChoice();
  const listRef = useRef<HTMLUListElement>(null);
  const width = useElementWidth(listRef, PHONE_WIDTH);
  const longest = Math.max(
    ...services.map((service) => quoteService(service, LONGEST_HAIR).minutes),
  );
  const pixelsPerMinute = (Math.min(width, 640) - ROOM_FOR_LABELS) / longest;

  return (
    <section className={styles.section} id="servicos" aria-labelledby="servicos-titulo">
      <div className={styles.intro}>
        <h2 id="servicos-titulo">Quanto tempo, quanto custa</h2>
        <p className={styles.hair}>
          <CurlGlyph type={hair.type} length={72} />
          <span>
            Para cabelo {describeHair(hair)}.{' '}
            <SectionLink section="cabelo">Trocar o cabelo</SectionLink>
          </span>
        </p>
        <p>
          O tipo de cabelo muda o tempo, nunca o preço: ondulado, cacheado e crespo pagam igual. O
          comprimento muda os dois, porque gasta mais produto.
        </p>
      </div>
      <ul ref={listRef} className={styles.list}>
        {services.map((service) => (
          <ServiceRow
            key={service.id}
            service={service}
            hair={hair}
            pixelsPerMinute={pixelsPerMinute}
          />
        ))}
      </ul>
    </section>
  );
}

interface ServiceRowProps {
  service: Service;
  hair: HairProfile;
  pixelsPerMinute: number;
}

function ServiceRow({ service, hair, pixelsPerMinute }: ServiceRowProps) {
  const { minutes, priceInCents } = quoteService(service, hair);
  const length = minutes * pixelsPerMinute;
  const line = curlLine(hair.type, { length, height: RULER.curl, strokeWidth: RULER.stroke });
  return (
    <li className={styles.row}>
      <h3>
        <Link href={`/marcar?servicos=${service.id}`} className={styles.link}>
          {service.name}
        </Link>
      </h3>
      <p className={styles.price}>{formatPrice(priceInCents)}</p>
      <p className={styles.summary}>{service.summary}</p>
      <p className={styles.time}>
        <svg width={length + RULER.stroke} height={RULER.height} aria-hidden="true">
          <path d={line} transform={`translate(1 ${RULER.height / 2})`} />
        </svg>
        {formatDuration(minutes)}
      </p>
      <span className={styles.action} aria-hidden="true">
        Marcar
      </span>
    </li>
  );
}
