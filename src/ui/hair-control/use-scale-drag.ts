// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState, type PointerEvent } from 'react';
import { HAIR_TYPES, type HairType } from '../../domain/hair';

const LAST_POSITION = HAIR_TYPES.length - 1;
/** Quanto do gesto na mecha atravessa a escala: um arrasto de ponta a ponta percorre tudo. */
const STRAND_SENSITIVITY = 1.15;

interface Drag {
  startX: number;
  startPosition: number;
  position: number;
}

interface PointerHandlers {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp: () => void;
  onPointerCancel: () => void;
}

export interface ScaleDrag {
  /** Onde o controle está agora: um tipo certinho ou o meio do caminho entre dois. */
  position: number;
  /** Para o trilho: o controle vai para onde o dedo está. */
  onTrack: PointerHandlers;
  /** Para a mecha: o controle anda o tanto que o dedo andou. */
  onStrand: PointerHandlers;
}

/** Arrastar passa de um cacho ao outro sem degrau. Soltar assenta no tipo mais próximo. */
export function useScaleDrag(type: HairType, onChange: (type: HairType) => void): ScaleDrag {
  const restingPosition = HAIR_TYPES.indexOf(type);
  const [drag, setDrag] = useState<Drag | null>(null);

  const begin = (event: PointerEvent<HTMLElement>, position: number) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ startX: event.clientX, startPosition: position, position });
    settleOn(position);
  };
  const moveTo = (position: number) => {
    if (!drag) return;
    setDrag({ ...drag, position });
    settleOn(position);
  };
  const settleOn = (position: number) => {
    const nearest = HAIR_TYPES[Math.round(position)];
    if (nearest && nearest !== type) onChange(nearest);
  };
  const release = () => setDrag(null);

  return {
    position: drag?.position ?? restingPosition,
    onTrack: {
      onPointerDown: (event) => begin(event, positionUnder(event)),
      onPointerMove: (event) => moveTo(positionUnder(event)),
      onPointerUp: release,
      onPointerCancel: release,
    },
    onStrand: {
      onPointerDown: (event) => begin(event, restingPosition),
      onPointerMove: (event) => drag && moveTo(positionAfterPull(event, drag)),
      onPointerUp: release,
      onPointerCancel: release,
    },
  };
}

function positionUnder({ clientX, currentTarget }: PointerEvent<HTMLElement>): number {
  const { left, width } = currentTarget.getBoundingClientRect();
  return clamp(((clientX - left) / width) * HAIR_TYPES.length - 0.5);
}

function positionAfterPull(
  { clientX, currentTarget }: PointerEvent<HTMLElement>,
  { startX, startPosition }: Drag,
): number {
  const travelled = (clientX - startX) / currentTarget.getBoundingClientRect().width;
  return clamp(startPosition + travelled * LAST_POSITION * STRAND_SENSITIVITY);
}

function clamp(position: number): number {
  return Math.min(Math.max(position, 0), LAST_POSITION);
}
