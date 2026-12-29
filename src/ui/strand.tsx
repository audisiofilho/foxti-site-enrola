// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useEffect, useRef } from 'react';
import { StrandAnimation, type StrandPose } from '../curl/strand-animation';

interface StrandProps extends StrandPose {
  className?: string | undefined;
}

/** A mecha grande, que muda de forma com o tipo e de tamanho com o comprimento do cabelo. */
export function Strand({ position, reach, className }: StrandProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<StrandAnimation>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animation = new StrandAnimation(canvasRef.current, { isStill });
    animationRef.current = animation;
    return () => animation.stop();
  }, []);

  useEffect(() => animationRef.current?.aimAt({ position, reach }), [position, reach]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
