// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useRef } from 'react';
import { SiteFooter } from '../site-footer';
import { SiteHeader } from '../site-header';
import { AgreementSection } from './agreement-section';
import { BookingBar } from './booking-bar';
import { Hero } from './hero';
import { PlaceSection } from './place-section';
import { QuestionsSection } from './questions-section';
import { ServiceMenu } from './service-menu';
import { TeamSection } from './team-section';

export function HomePage() {
  const ctaRef = useRef<HTMLAnchorElement>(null);
  return (
    <>
      <SiteHeader ground="wall" />
      <main>
        <Hero ctaRef={ctaRef} />
        <ServiceMenu />
        <TeamSection />
        <AgreementSection />
        <PlaceSection />
        <QuestionsSection />
      </main>
      <SiteFooter />
      <BookingBar hiddenBy={ctaRef} />
    </>
  );
}
