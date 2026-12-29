// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useEffect, useState, type RefObject } from 'react';

/** A largura do elemento na tela, para desenhar linha sem esticar. Começa no palpite. */
export function useElementWidth(ref: RefObject<Element | null>, firstGuess: number): number {
  const [width, setWidth] = useState(firstGuess);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);

  return width;
}
