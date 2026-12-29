// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState } from 'react';
import type { Slot } from '../../domain/availability';
import { OpenDialog } from '../../ui/dialog';
import { Tabs } from '../../ui/tabs';
import { BlockForm } from './block-form';
import { BookForm } from './book-form';

type Purpose = 'book' | 'block';

const PURPOSES = [
  { value: 'book', label: 'Marcar cliente' },
  { value: 'block', label: 'Bloquear' },
] as const;

/** O que fazer com um espaço livre: marcar alguém ou fechar o horário. */
export function NewBookingDialog({ slot, onClose }: { slot: Slot; onClose: () => void }) {
  const [purpose, setPurpose] = useState<Purpose>('book');
  return (
    <OpenDialog title="Novo horário" onClose={onClose}>
      <Tabs options={PURPOSES} selected={purpose} onSelect={setPurpose} label="O que fazer" />
      {purpose === 'book' ? (
        <BookForm slot={slot} onDone={onClose} />
      ) : (
        <BlockForm slot={slot} onDone={onClose} />
      )}
    </OpenDialog>
  );
}
