// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { ComponentProps } from 'react';
import { Link, useLocation } from 'wouter';

type SectionLinkProps = { section: string } & Omit<ComponentProps<'a'>, 'href' | 'onClick'>;

/** Leva a uma seção da página inicial, esteja a pessoa nela ou em outra página. */
export function SectionLink({ section, ...props }: SectionLinkProps) {
  const [path] = useLocation();
  const scrollIfHere = () => {
    if (path === '/') document.getElementById(section)?.scrollIntoView();
  };
  return <Link href={`/#${section}`} onClick={scrollIfHere} {...props} />;
}
