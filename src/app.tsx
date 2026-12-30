// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { Suspense, lazy } from 'react';
import { Route, Router, Switch } from 'wouter';
import { CatalogGate, SalonProvider } from './react/salon-context';
import { usePageChange } from './react/use-page-change';
import type { Salon } from './salon/salon';
import { BookedPage } from './site/appointment/booked-page';
import { BookingPage } from './site/booking/booking-page';
import { OwnAppointmentPage } from './site/appointment/own-appointment-page';
import { HomePage } from './site/home/home-page';
import { NotFoundPage } from './site/not-found-page';
import { WaitlistPage } from './site/waitlist/waitlist-page';

const PanelApp = lazy(() => import('./panel/panel-app'));

const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, '');

export function App({ salon }: { salon: Salon }) {
  return (
    <Router base={BASE_PATH}>
      <SalonProvider salon={salon}>
        <PageChange />
        <CatalogGate>
          <Switch>
            <Route path="/" component={HomePage} />
            <Route path="/marcar" component={BookingPage} />
            <Route path="/marcado" component={BookedPage} />
            <Route path="/meu-horario" component={OwnAppointmentPage} />
            <Route path="/lista-de-espera" component={WaitlistPage} />
            <Route path="/painel/*?">
              <Suspense>
                <PanelApp />
              </Suspense>
            </Route>
            <Route component={NotFoundPage} />
          </Switch>
        </CatalogGate>
      </SalonProvider>
    </Router>
  );
}

/** Dentro do Router, para saber a página atual sem redesenhar o aplicativo inteiro. */
function PageChange() {
  usePageChange();
  return null;
}
