// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState } from 'react';
import { Tabs } from '../../ui/tabs';
import { PageHeader, PanelPage } from '../page-header';
import { usePanel } from '../panel-data';
import { ClosuresForm } from './closures-form';
import { PolicyForm } from './policy-form';
import { ProfessionalForm } from './professional-form';
import { ServiceForm } from './service-form';
import styles from './settings-page.module.css';

const TOPICS = [
  { value: 'services', label: 'Serviços' },
  { value: 'team', label: 'Equipe' },
  { value: 'rules', label: 'Regras' },
] as const;
type Topic = (typeof TOPICS)[number]['value'];

/** O que o salão decide. Guardou aqui, mudou na hora no site. */
export function SettingsPage() {
  const { catalog } = usePanel();
  const [topic, setTopic] = useState<Topic>('services');
  return (
    <PanelPage>
      <PageHeader title="Serviços e equipe">
        Mudou aqui, muda na hora no site. O que já está marcado continua com o tempo e o preço
        combinados.
      </PageHeader>
      <Tabs label="O que mudar" options={TOPICS} selected={topic} onSelect={setTopic} />
      {topic === 'services' && (
        <div className={styles.list}>
          {catalog.services.map((service) => (
            <ServiceForm key={service.id} service={service} />
          ))}
        </div>
      )}
      {topic === 'team' && (
        <div className={styles.list}>
          {catalog.professionals.map((professional) => (
            <ProfessionalForm key={professional.id} professional={professional} />
          ))}
        </div>
      )}
      {topic === 'rules' && (
        <div className={styles.rules}>
          <PolicyForm />
          <ClosuresForm />
        </div>
      )}
    </PanelPage>
  );
}
