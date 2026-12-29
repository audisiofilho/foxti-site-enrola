// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { familyOf, type HairLength, type HairProfile } from '../domain/hair';
import { bend, createGuide, type Guide, type Point } from './guide';
import { shapeOf, type CurlShape } from './shapes';
import { traceCurl } from './trace';

export interface PersonLook {
  skin: string;
  shirt: string;
  /** Do fundo da mecha ao brilho. */
  hair: readonly [shadow: string, body: string, light: string];
}

const APRON = '#14286b';
const HEAD = { x: 0, y: 112, width: 43, height: 53 };
const CROWN_Y = 62;
const LOCK_CURL = 7.5;
const LOCK_WIDTH = 5.2;

/** Até onde o cabelo solto desce. */
const FALL_TO: Readonly<Record<HairLength, number>> = {
  short: 172,
  medium: 214,
  long: 262,
  extraLong: 300,
};
/** Quanto o crespo cresce em volta da cabeça. */
const VOLUME: Readonly<Record<HairLength, number>> = {
  short: 12,
  medium: 34,
  long: 48,
  extraLong: 58,
};

/** Pinta uma pessoa de costas, com a origem no meio da largura e no alto da figura. */
export function paintPerson(
  context: CanvasRenderingContext2D,
  hair: HairProfile,
  look: PersonLook,
): void {
  context.lineCap = 'round';
  context.lineJoin = 'round';
  paintBody(context, look);
  if (familyOf(hair.type) === 'coily') paintHalo(context, hair, look);
  else if (hair.length === 'short') paintCrop(context, hair, look);
  else paintLoose(context, hair, look);
}

function paintBody(context: CanvasRenderingContext2D, { skin, shirt }: PersonLook): void {
  context.fillStyle = skin;
  context.fill(new Path2D('M-19 140C-19 176 -22 190 -34 206L34 206C22 190 19 176 19 140Z'));
  context.fillStyle = shirt;
  context.fill(
    new Path2D(
      'M-31 194C-46 210 -78 212 -98 224C-114 234 -118 262 -118 300L118 300C118 262 114 234 98 224C78 212 46 210 31 194C20 208 -20 208 -31 194Z',
    ),
  );
  context.strokeStyle = APRON;
  context.lineWidth = 13;
  context.lineCap = 'butt';
  context.stroke(new Path2D('M-55 207C-40 246 10 282 52 306M55 207C40 246 -10 282 -52 306'));
  context.lineCap = 'round';
}

function paintHead(context: CanvasRenderingContext2D, fill: string): void {
  context.fillStyle = fill;
  context.beginPath();
  context.ellipse(HEAD.x, HEAD.y, HEAD.width, HEAD.height, 0, 0, Math.PI * 2);
  context.fill();
}

/** Ondulado e cacheado soltos: as mechas saem do alto da cabeça e caem em volta dela. */
function paintLoose(
  context: CanvasRenderingContext2D,
  hair: HairProfile,
  { hair: tones }: PersonLook,
): void {
  const bottom = FALL_TO[hair.length];
  const halfWidth = HEAD.width + 24;
  context.fillStyle = tones[0];
  context.fill(
    new Path2D(
      `M0 ${CROWN_Y - 7}C${halfWidth * 0.8} ${CROWN_Y - 8} ${halfWidth} ${CROWN_Y + 30} ${halfWidth + 3} ${bottom - 24}C${halfWidth * 0.6} ${bottom - 6} ${-halfWidth * 0.6} ${bottom - 6} ${-halfWidth - 3} ${bottom - 24}C${-halfWidth} ${CROWN_Y + 30} ${-halfWidth * 0.8} ${CROWN_Y - 8} 0 ${CROWN_Y - 7}Z`,
    ),
  );

  const locks = 19;
  const sides = Array.from({ length: locks }, (_, index) => (index / (locks - 1)) * 2 - 1);
  // Primeiro as da ponta, por último a do meio: quem está de costas mostra o meio por cima.
  for (const side of sides.toSorted((a, b) => Math.abs(b) - Math.abs(a))) {
    const uneven = Math.sin(side * 23) * 9;
    const guide = createGuide(
      { x: side * 16, y: CROWN_Y - 4 },
      { x: side * halfWidth * 0.98, y: CROWN_Y - 12 + Math.abs(side) * 6 },
      { x: side * (halfWidth + 6), y: HEAD.y + 24 },
      { x: side * (halfWidth + 2), y: bottom - Math.abs(side) * 22 + uneven },
    );
    paintLock(context, guide, shapeOf(hair.type), tones, side);
  }
}

/** Crespo: as mechas crescem para fora, em volta da cabeça inteira. */
function paintHalo(
  context: CanvasRenderingContext2D,
  hair: HairProfile,
  { hair: tones }: PersonLook,
): void {
  const volume = VOLUME[hair.length];
  const center = { x: 0, y: HEAD.y - 10 };
  const radius = { x: HEAD.width + volume, y: HEAD.height + volume * 0.82 };
  context.fillStyle = tones[0];
  context.beginPath();
  context.ellipse(center.x, center.y, radius.x - 4, radius.y - 4, 0, 0, Math.PI * 2);
  context.fill();

  const rings = [
    { from: 0.58, to: 1.04, locks: 34 },
    { from: 0.3, to: 0.78, locks: 24 },
    { from: 0.04, to: 0.5, locks: 15 },
  ];
  for (const [ringIndex, ring] of rings.entries()) {
    for (let index = 0; index < ring.locks; index++) {
      const angle = (index / ring.locks) * Math.PI * 2 + ringIndex * 0.4;
      const reach = ring.to + Math.sin(index * 7.3) * 0.035;
      const place = (amount: number, turn = 0): Point => ({
        x: center.x + Math.sin(angle + turn) * radius.x * amount,
        y: center.y - Math.cos(angle + turn) * radius.y * amount,
      });
      const guide = createGuide(
        place(ring.from),
        place(ring.from + (reach - ring.from) * 0.35, 0.05),
        place(ring.from + (reach - ring.from) * 0.7, 0.05),
        place(reach),
      );
      paintLock(context, guide, shapeOf(hair.type), tones, Math.sin(angle));
    }
  }
}

/** Curto dos lados e cacho em cima. */
function paintCrop(
  context: CanvasRenderingContext2D,
  hair: HairProfile,
  { skin, hair: tones }: PersonLook,
): void {
  context.fillStyle = skin;
  for (const side of [-1, 1]) {
    context.beginPath();
    context.ellipse(side * (HEAD.width + 2), HEAD.y + 14, 7, 13, side * 0.2, 0, Math.PI * 2);
    context.fill();
  }
  paintHead(context, skin);
  const fade = context.createLinearGradient(0, HEAD.y - 6, 0, HEAD.y + 48);
  fade.addColorStop(0, tones[0]);
  fade.addColorStop(0.35, tones[0]);
  fade.addColorStop(1, 'rgb(0 0 0 / 0)');
  context.save();
  context.beginPath();
  context.ellipse(HEAD.x, HEAD.y, HEAD.width, HEAD.height, 0, 0, Math.PI * 2);
  context.clip();
  context.fillStyle = fade;
  context.fillRect(-60, 40, 120, 130);
  context.restore();

  const rows = [
    { from: 0.78, to: 1.34, locks: 19, spread: 1.38 },
    { from: 0.5, to: 1.12, locks: 15, spread: 1.32 },
    { from: 0.22, to: 0.86, locks: 11, spread: 1.25 },
  ];
  for (const [rowIndex, row] of rows.entries()) {
    for (let index = 0; index < row.locks; index++) {
      const angle = ((index / (row.locks - 1)) * 2 - 1) * row.spread + rowIndex * 0.03;
      const place = (amount: number, turn = 0): Point => ({
        x: Math.sin(angle + turn) * HEAD.width * amount,
        y: HEAD.y - 6 - Math.cos(angle + turn) * HEAD.height * amount,
      });
      const bendSide = Math.sign(angle) || 1;
      const guide = createGuide(
        place(row.from),
        place(row.from + 0.25),
        place(row.to, bendSide * 0.08),
        place(row.to - 0.04, bendSide * 0.28),
      );
      paintLock(context, guide, shapeOf(hair.type), tones, Math.sin(angle));
    }
  }
}

/** Uma mecha: sombra larga, corpo e um fio de luz. */
function paintLock(
  context: CanvasRenderingContext2D,
  guide: Guide,
  shape: CurlShape,
  [shadow, body, light]: PersonLook['hair'],
  side: number,
): void {
  const small: CurlShape = {
    ...shape,
    radius: LOCK_CURL * (shape.fold > 0.5 ? 0.62 : 1),
    pitch: Math.max((shape.pitch * LOCK_CURL) / shape.radius, LOCK_WIDTH * 1.7),
    drift: 0,
  };
  const path = new Path2D();
  const curl = traceCurl(small, {
    length: guide.length,
    openOver: guide.length * 0.3,
    closeOver: guide.length * 0.2,
    endTurn: Math.PI * 0.4,
  });
  // As mechas de um lado da cabeça espelham as do outro.
  for (const { x, y } of bend(curl, guide, side < 0 ? -1 : 1)) path.lineTo(x, y);

  const layers = [
    { color: shadow, width: LOCK_WIDTH + 2.4 },
    { color: body, width: LOCK_WIDTH },
    { color: light, width: LOCK_WIDTH * 0.26 },
  ];
  for (const { color, width } of layers) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.stroke(path);
  }
}
