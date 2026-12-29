// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { Route, Router, Switch } from 'wouter';
import { SalonProvider } from './react/salon-context';
import type { Salon } from './salon/salon';
import { BookedPage } from './site/appointment/booked-page';
import { BookingPage } from './site/booking/booking-page';
import { HomePage } from './site/home/home-page';

const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, '');

export function App({ salon }: { salon: Salon }) {
  return (
    <Router base={BASE_PATH}>
      <SalonProvider salon={salon}>
        <Switch>
          <Route path="/" component={HomePage} />
          <Route path="/marcar" component={BookingPage} />
          <Route path="/marcado" component={BookedPage} />
        </Switch>
      </SalonProvider>
    </Router>
  );
}
