// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { findProfessional } from '../../domain/catalog';
import type { TimeBlock } from '../../domain/records';
import { useSalon } from '../../react/salon-context';
import { formatShortDay, formatSpan } from '../../text/when';
import { Button } from '../../ui/button';
import { OpenDialog } from '../../ui/dialog';
import { useNotifier } from '../notifier';
import { usePanel } from '../panel-data';

/** Um bloqueio já feito, com a saída para liberar o horário. */
export function BlockDialog({ block, onClose }: { block: TimeBlock; onClose: () => void }) {
  const { catalog } = usePanel();
  const { staff } = useSalon();
  const { run } = useNotifier();
  const release = async () => {
    const wasDone = await run(
      staff.removeBlock(block.id),
      'Liberado. O horário voltou para o site.',
    );
    if (wasDone) onClose();
  };
  return (
    <OpenDialog title={block.reason} onClose={onClose}>
      <p>
        {findProfessional(catalog, block.professionalId).name}, {formatShortDay(block.date)},{' '}
        {formatSpan(block)}.
      </p>
      <Button onClick={() => void release()}>Liberar o horário</Button>
    </OpenDialog>
  );
}
