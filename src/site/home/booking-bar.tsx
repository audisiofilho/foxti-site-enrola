// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useEffect, useState, type RefObject } from 'react';
import { ButtonLink } from '../../ui/button';
import styles from './booking-bar.module.css';

/** No celular, "Marcar horário" acompanha a rolagem enquanto o botão da abertura está fora da tela. */
export function BookingBar({ hiddenBy }: { hiddenBy: RefObject<Element | null> }) {
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    if (!hiddenBy.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setIsShown(!entry.isIntersecting);
    });
    observer.observe(hiddenBy.current);
    return () => observer.disconnect();
  }, [hiddenBy]);

  return (
    <div className={styles.bar} inert={!isShown} data-shown={isShown}>
      <ButtonLink href="/marcar">Marcar horário</ButtonLink>
    </div>
  );
}
