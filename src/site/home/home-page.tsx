// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { SiteHeader } from '../site-header';
import { Hero } from './hero';
import { ServiceMenu } from './service-menu';

export function HomePage() {
  return (
    <>
      <SiteHeader ground="wall" />
      <main>
        <Hero />
        <ServiceMenu />
      </main>
    </>
  );
}
