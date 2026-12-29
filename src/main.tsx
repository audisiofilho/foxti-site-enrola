// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app';

const root = document.getElementById('root');
if (!root) throw new Error('A página não tem o elemento #root.');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
