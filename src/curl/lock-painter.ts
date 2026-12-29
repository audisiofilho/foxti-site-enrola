// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { followHair, hasLoops, traceSpine, type LockPose, type SpinePoint } from './lock-fibers';
import { clamp, mix } from './math';

/** Do fio na sombra ao fio no sol: castanho escuro, sem chegar no cobre. */
const TONES = [
  '#110805',
  '#1c0e08',
  '#29150c',
  '#381e12',
  '#48291a',
  '#5a3623',
  '#6f462f',
  '#87593e',
  '#a07050',
  '#b98965',
];

const SHADOW = 'rgb(18 8 4 / 0.2)';
/** Camadas da sombra: a margem além da mecha e a partir de que profundidade ela aparece. */
const SHADOW_LAYERS = [
  { margin: 18, depth: 0.72 },
  { margin: 12, depth: 0.65 },
  { margin: 7, depth: 0.58 },
  { margin: 2, depth: 0.51 },
];

/**
 * Pinta a mecha: os fios de trás, a sombra de quem passa na frente e os fios da frente. Os pedaços
 * são juntados por tom, para o navegador desenhar milhares de pontos em poucas pinceladas.
 */
export function paintLock(context: CanvasRenderingContext2D, pose: LockPose): void {
  const { shape, scale, hairs } = pose;
  const spine = traceSpine(pose);
  const behind = TONES.map(() => new Path2D());
  const front = TONES.map(() => new Path2D());
  for (const hair of hairs) {
    let path: Path2D | undefined;
    let [lastX, lastY, middleX, middleY] = [0, 0, 0, 0];
    // Curva de meio a meio, com o ponto no papel de ímã: a dobra miúda sai redonda com poucos pontos.
    followHair(hair, spine, pose, (x, y, isBehind, light) => {
      const next = (isBehind ? behind : front)[Math.round(light * (TONES.length - 1))];
      if (!next) return;
      if (path) {
        if (next !== path) next.moveTo(middleX, middleY);
        middleX = (lastX + x) / 2;
        middleY = (lastY + y) / 2;
        next.quadraticCurveTo(lastX, lastY, middleX, middleY);
      } else {
        next.moveTo(x, y);
        middleX = x;
        middleY = y;
      }
      path = next;
      lastX = x;
      lastY = y;
    });
  }

  const hairWidth = clamp((shape.thickness * scale * 3.2) / hairs.length, 0.75, 1.5);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  strokeByTone(context, behind, hairWidth);
  if (hasLoops(shape)) castShadow(context, spine, pose);
  strokeByTone(context, front, hairWidth);
}

/** Do escuro ao claro: os fios que pegam luz ficam por cima, e são mais finos. */
function strokeByTone(
  context: CanvasRenderingContext2D,
  paths: readonly Path2D[],
  hairWidth: number,
): void {
  for (const [index, path] of paths.entries()) {
    context.strokeStyle = TONES[index] ?? SHADOW;
    context.lineWidth = hairWidth * mix(1.25, 0.8, index / (TONES.length - 1));
    context.stroke(path);
  }
}

/** Sombra macia de quem passa na frente, só em cima dos fios de trás. O fundo continua limpo. */
function castShadow(
  context: CanvasRenderingContext2D,
  spine: readonly SpinePoint[],
  { shape, scale }: LockPose,
): void {
  context.save();
  context.globalCompositeOperation = 'source-atop';
  context.lineCap = 'butt';
  context.strokeStyle = SHADOW;
  for (const { margin, depth } of SHADOW_LAYERS) {
    const path = new Path2D();
    let isDrawing = false;
    for (const { x, turn, radius, sway } of spine) {
      const sine = Math.sin(turn);
      if (sine >= depth) {
        const shadeX = (x + radius * shape.lean * sine) * scale;
        const shadeY = (sway - radius * Math.cos(turn)) * scale;
        if (isDrawing) path.lineTo(shadeX, shadeY);
        else path.moveTo(shadeX, shadeY);
      }
      isDrawing = sine >= depth;
    }
    context.lineWidth = (shape.thickness * 2 + margin) * scale;
    context.stroke(path);
  }
  context.restore();
}
