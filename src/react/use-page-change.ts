// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import pages from '../pages.json';

/** Ao trocar de página: título certo na aba e leitura desde o começo ou da seção pedida. */
export function usePageChange(): void {
  const [path] = useLocation();
  const isFirstPage = useRef(true);

  useEffect(() => {
    document.title = pages.find((page) => page.path === path)?.title ?? 'Enrola';
    const section = document.getElementById(window.location.hash.slice(1));
    if (section) section.scrollIntoView();
    else if (!isFirstPage.current) window.scrollTo({ top: 0, behavior: 'instant' });
    isFirstPage.current = false;
  }, [path]);
}
