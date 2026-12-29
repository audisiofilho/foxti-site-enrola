// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useEffect, useRef, useState } from 'react';
import { smoothStep } from '../curl/trace';

const DURATION_MS = 450;

/** Leva um número até o novo valor aos poucos, para a mudança ser vista. */
export function useEased(target: number): number {
  const [value, setValue] = useState(target);
  const valueRef = useRef(target);

  useEffect(() => {
    const from = valueRef.current;
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const startedAt = performance.now();
    let frame = requestAnimationFrame(function step(time) {
      const progress = isStill ? 1 : Math.min(1, Math.max(0, (time - startedAt) / DURATION_MS));
      valueRef.current = from + (target - from) * smoothStep(progress);
      setValue(valueRef.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return value;
}
