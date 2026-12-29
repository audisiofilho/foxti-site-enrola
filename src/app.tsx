// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { Route, Router, Switch } from 'wouter';
import { SalonProvider } from './react/salon-context';
import type { Salon } from './salon/salon';
import { HomePage } from './site/home/home-page';

const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, '');

export function App({ salon }: { salon: Salon }) {
  return (
    <Router base={BASE_PATH}>
      <SalonProvider salon={salon}>
        <Switch>
          <Route path="/" component={HomePage} />
        </Switch>
      </SalonProvider>
    </Router>
  );
}
