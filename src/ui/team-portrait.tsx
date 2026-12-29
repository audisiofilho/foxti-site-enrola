// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useEffect, useRef } from 'react';
import { paintPerson, type PersonLook } from '../curl/portrait-painter';
import type { Professional } from '../domain/catalog';
import { joinWords } from '../text/words';

/** Quanto o ombro de um passa por trás do ombro do outro. */
const SHOULDER_TO_SHOULDER = 205;
/** Folga de cada lado para o ombro de quem está na ponta não ser cortado. */
const SIDE_ROOM = 18;
const VISIBLE_HEIGHT = 288;

const LOOKS: readonly PersonLook[] = [
  { skin: '#8a5333', shirt: '#ffffff', hair: ['#1d0f0a', '#4a2214', '#a8643a'] },
  { skin: '#4f2c1c', shirt: '#9fd9ca', hair: ['#120b09', '#2c1813', '#6d4632'] },
  { skin: '#c98f64', shirt: '#ffffff', hair: ['#3a1c10', '#7a4122', '#d39556'] },
  { skin: '#6e3f27', shirt: '#9fd9ca', hair: ['#150c09', '#38190f', '#8a5231'] },
];

interface TeamPortraitProps {
  team: readonly Professional[];
  className?: string | undefined;
}

/** A equipe de costas, lado a lado, cada um com o próprio cabelo. */
export function TeamPortrait({ team, className }: TeamPortraitProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const groupWidth = SHOULDER_TO_SHOULDER * team.length + SIDE_ROOM * 2;

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const paint = () => {
      const scale = canvas.clientWidth / groupWidth;
      const ratio = Math.min(window.devicePixelRatio, 2);
      canvas.width = Math.round(groupWidth * scale * ratio);
      canvas.height = Math.round(VISIBLE_HEIGHT * scale * ratio);
      for (const [index, { hair }] of team.entries()) {
        const look = LOOKS[index % LOOKS.length];
        if (!look) continue;
        const zoom = scale * ratio;
        const center = SIDE_ROOM + SHOULDER_TO_SHOULDER * (index + 0.5);
        context.setTransform(zoom, 0, 0, zoom, center * zoom, 0);
        paintPerson(context, hair, look);
      }
    };
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [team, groupWidth]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ aspectRatio: `${groupWidth} / ${VISIBLE_HEIGHT}` }}
      role="img"
      aria-label={`Desenho da equipe de costas: ${joinWords(team.map(({ name }) => name))}.`}
    />
  );
}
