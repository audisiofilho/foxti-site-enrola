// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { Route, Switch } from 'wouter';
import { AgendaPage } from './agenda/agenda-page';
import { NotifierProvider } from './notifier';
import { PanelDataProvider } from './panel-data';
import { PanelLayout } from './panel-layout';

/** O painel da equipe. Chega em um arquivo separado, para não pesar no site de quem só marca. */
export default function PanelApp() {
  return (
    <PanelDataProvider>
      <NotifierProvider>
        <PanelLayout>
          <Switch>
            <Route path="/painel" component={AgendaPage} />
          </Switch>
        </PanelLayout>
      </NotifierProvider>
    </PanelDataProvider>
  );
}
