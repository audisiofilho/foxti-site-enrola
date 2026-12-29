// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useId, type ReactNode } from 'react';
import { findFirstSlot } from '../../domain/availability';
import { professionalsWhoDo, type Professional, type Service } from '../../domain/catalog';
import { useCatalog } from '../../react/salon-context';
import { useSlotSearch } from '../../scheduling/use-slot-search';
import { formatShortDay, formatTime } from '../../text/when';
import { joinWords } from '../../text/words';
import { CurlGlyph } from '../../ui/curl-glyph';
import type { Booking } from './booking-draft';
import styles from './professional-step.module.css';
import { Step } from './step';

interface ProfessionalStepProps {
  booking: Booking;
  onChange: (professionalId: string | null) => void;
}

export function ProfessionalStep({ booking, onChange }: ProfessionalStepProps) {
  const catalog = useCatalog();
  const { serviceIds, services, quote, professionalId } = booking;
  const everyone = useSlotSearch({
    serviceIds,
    durationMinutes: quote.minutes,
    professionalId: null,
  });
  const able = professionalsWhoDo(catalog, serviceIds);

  /** O primeiro horário de cada um, para escolher sem precisar tentar um por um. */
  const firstTimeOf = (professionals: readonly Professional[]): string => {
    if (!everyone || services.length === 0) return '';
    const slot = findFirstSlot({ ...everyone, professionals });
    return slot
      ? `A partir de ${formatShortDay(slot.date)}, às ${formatTime(slot.startsAt)}`
      : 'Sem horário nas próximas semanas';
  };

  return (
    <Step id="professional" number={3} title="Com quem">
      <div className={styles.options}>
        <Option
          isChosen={professionalId === null}
          onChoose={() => onChange(null)}
          title="Quem estiver livre primeiro"
          detail={firstTimeOf(able)}
        />
        {catalog.professionals
          .filter(({ isActive }) => isActive)
          .map((professional) => {
            const isAble = able.includes(professional);
            return (
              <Option
                key={professional.id}
                isChosen={professionalId === professional.id}
                isDisabled={!isAble}
                onChoose={() => onChange(professional.id)}
                title={professional.name}
                detail={
                  isAble
                    ? firstTimeOf([professional])
                    : `Não faz ${joinWords(missingServices(professional, services))}`
                }
                mark={<CurlGlyph type={professional.hair.type} length={34} />}
              />
            );
          })}
      </div>
    </Step>
  );
}

function missingServices(professional: Professional, services: readonly Service[]): string[] {
  return services
    .filter(({ id }) => !professional.serviceIds.includes(id))
    .map(({ name }) => name.toLowerCase());
}

interface OptionProps {
  title: string;
  detail: string;
  isChosen: boolean;
  isDisabled?: boolean;
  onChoose: () => void;
  mark?: ReactNode;
}

function Option({ title, detail, isChosen, isDisabled = false, onChoose, mark }: OptionProps) {
  const detailId = useId();
  return (
    <label className={styles.option}>
      <input
        type="radio"
        name="professional"
        checked={isChosen}
        disabled={isDisabled}
        onChange={onChoose}
        aria-describedby={detail ? detailId : undefined}
      />
      <span className={styles.title}>{title}</span>
      {mark && <span className={styles.mark}>{mark}</span>}
      {detail && (
        <span id={detailId} className={styles.detail}>
          {detail}
        </span>
      )}
    </label>
  );
}
