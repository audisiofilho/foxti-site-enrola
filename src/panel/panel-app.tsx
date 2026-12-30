// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { Route, Switch } from 'wouter';
import { AgendaPage } from './agenda/agenda-page';
import { ClientsPage } from './clients/clients-page';
import { NotifierProvider } from './notifier';
import { PageHeader, PanelPage } from './page-header';
import { PanelDataProvider } from './panel-data';
import { NumbersPage } from './numbers/numbers-page';
import { OpeningsPage } from './openings/openings-page';
import { PanelLayout } from './panel-layout';
import { RemindersPage } from './reminders/reminders-page';
import { StaffGate } from './staff-gate';
import { SettingsPage } from './settings/settings-page';

/** O painel da equipe. Chega em um arquivo separado, para não pesar no site de quem só marca. */
export default function PanelApp() {
  return (
    <StaffGate>
      <PanelDataProvider>
        <NotifierProvider>
          <PanelLayout>
            <Switch>
              <Route path="/painel" component={AgendaPage} />
              <Route path="/painel/lembretes" component={RemindersPage} />
              <Route path="/painel/encaixes" component={OpeningsPage} />
              <Route path="/painel/clientes" component={ClientsPage} />
              <Route path="/painel/salao" component={SettingsPage} />
              <Route path="/painel/numeros" component={NumbersPage} />
              <Route>
                <PanelPage>
                  <PageHeader title="Essa tela não existe">Escolha outra no menu.</PageHeader>
                </PanelPage>
              </Route>
            </Switch>
          </PanelLayout>
        </NotifierProvider>
      </PanelDataProvider>
    </StaffGate>
  );
}
