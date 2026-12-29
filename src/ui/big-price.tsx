// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { formatAmount } from '../text/words';
import styles from './big-price.module.css';

interface BigPriceProps {
  cents: number;
  className?: string | undefined;
}

/** Preço em destaque: o número grande, o cifrão pequeno. */
export function BigPrice({ cents, className = '' }: BigPriceProps) {
  return (
    <span className={`${styles.price} ${className}`}>
      <small>R$</small> {formatAmount(cents)}
    </span>
  );
}
