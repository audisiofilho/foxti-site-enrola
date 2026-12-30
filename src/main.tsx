// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import '@fontsource-variable/asap/wght.css';
import '@fontsource-variable/sansita-swashed/wght.css';
import './styles/tokens.css';
import './styles/base.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app';
import { openSalon } from './salon/open-salon';

const root = document.getElementById('root');
if (!root) throw new Error('A página não tem o elemento #root.');

const salon = await openSalon();

createRoot(root).render(
  <StrictMode>
    <App salon={salon} />
  </StrictMode>,
);
