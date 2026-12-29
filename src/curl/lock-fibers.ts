// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { LockShape } from './lock-shapes';
import { FULL_TURN, clamp, mix, smoothStep } from './math';
import { drift, steadyRandom } from './noise';
/** A ponta termina descendo pela frente, em gancho. As voltas novas entram pela raiz. */
const TIP_TURN = Math.PI * 0.72;
const TIP_LENGTH = 130;
/** Quanto um fio pode terminar antes do outro. É o que afina a ponta. */
const UNEVEN_ENDS = 74;
/** Quanto os fios se abrem depois que a mecha acaba. */
const TIP_OPENING = 13;
/** Em quanto caminho um gomo dá a volta nos outros, e um fio dá a volta no próprio gomo. */
const LOCK_TWIST = 460;
const CLUMP_TWIST = 190;
const CLUMPS = 8;
const COILY_DISORDER = 1;

/** Um fio da mecha. Os números são sorteados uma vez e valem para sempre. */
export interface Hair {
  clump: number;
  /** Lugar dentro do gomo: distância do centro e ângulo. */
  distance: number;
  angle: number;
  phase: number;
  tone: number;
  light: number;
  endsAt: number;
  flyaway: number;
}

/** Um ponto do caminho que todos os fios dividem, medido da ponta para a raiz. */
export interface SpinePoint {
  fromTip: number;
  x: number;
  turn: number;
  radius: number;
  thickness: number;
  fullness: number;
  sway: number;
  slope: number;
}

export interface LockPose {
  shape: LockShape;
  length: number;
  scale: number;
  hairs: readonly Hair[];
}

/** Os fios saem em rodízio pelos gomos: qualquer começo da lista já é uma mecha inteira. */
export function createHairs(count: number): Hair[] {
  return Array.from({ length: count }, (_, index) => {
    const random = (salt: number) => steadyRandom(index * 7.31 + salt);
    const isLoose = index % 13 === 12;
    return {
      clump: index % CLUMPS,
      distance: isLoose ? 1.6 + random(1) * 1.4 : Math.sqrt(random(1)),
      angle: random(8) * FULL_TURN,
      phase: random(2) * 2 - 1,
      tone: random(4) * 2 - 1,
      light: random(5) * 2 - 1,
      endsAt: isLoose ? random(6) * 30 : random(6) ** 1.6 * UNEVEN_ENDS,
      flyaway: random(7) * 2 - 1,
    };
  });
}

/** Laço existe quando a volta anda para trás mais do que o fio avança. */
export function hasLoops({ lean, radius, pitch }: LockShape): boolean {
  return lean * radius * FULL_TURN > pitch;
}

export function traceSpine({ shape, length, scale }: LockPose): SpinePoint[] {
  const spine: SpinePoint[] = [];
  const end = length / scale;
  const wayAround = Math.max(FULL_TURN * shape.radius * 0.8, shape.pitch) * scale;
  const stepsPerTurn = clamp(Math.round(wayAround / 6), 11, 90);
  let turn = TIP_TURN;
  let fromTip = 0;

  while (fromTip < end) {
    const fullness = smoothStep(fromTip / TIP_LENGTH);
    const swayTurn = (FULL_TURN * fromTip) / shape.swayWave + 0.6;
    spine.push({
      fromTip,
      turn,
      fullness,
      x: end - fromTip,
      // Nenhuma volta é igual à outra: o raio e o passo variam um pouco pelo caminho.
      radius:
        shape.radius *
        mix(0.45, 1, fullness) *
        (1 + 0.12 * drift(fromTip / 118, 2) + 0.05 * drift(fromTip / 43, 3)),
      thickness: shape.thickness * mix(0.5, 1, fullness) * (1 + 0.3 * drift(fromTip / 92, 4)),
      sway: shape.sway * Math.sin(swayTurn),
      slope: ((-shape.sway * FULL_TURN) / shape.swayWave) * Math.cos(swayTurn),
    });
    turn -= FULL_TURN / stepsPerTurn;
    fromTip += (shape.pitch * (1 + 0.17 * drift(fromTip / 150, 1))) / stepsPerTurn;
  }
  return spine;
}

/**
 * Percorre um fio da ponta à raiz. Cada ponto chega com o lugar na tela, se está atrás da mecha e
 * quanta luz recebe, de 0 a 1. É chamado milhares de vezes por quadro, por isso não cria objetos.
 */
export function followHair(
  hair: Hair,
  spine: readonly SpinePoint[],
  { shape, scale }: LockPose,
  visit: (x: number, y: number, isBehind: boolean, light: number) => void,
): void {
  const isCoily = shape.disorder > COILY_DISORDER;
  const loops = hasLoops(shape);
  const clump = readClump(hair.clump, shape);
  const ownPhase = hair.phase * Math.min(0.42, shape.disorder * 0.6);

  for (const point of spine) {
    const { fromTip, thickness, radius, slope } = point;
    if (fromTip < hair.endsAt) continue;

    const turn = point.turn + clump.phase + ownPhase + clump.stretch * (point.turn - TIP_TURN);
    const sine = Math.sin(turn);

    // Os gomos giram em volta do centro da mecha e, no caminho, ora se juntam, ora se soltam.
    const lockAngle = clump.angle + (fromTip / LOCK_TWIST) * FULL_TURN;
    const gathering = clump.distance * (0.9 + 0.45 * drift(fromTip / 88, 20 + hair.clump));
    const clumpAngle = hair.angle + (fromTip / CLUMP_TWIST) * FULL_TURN;
    const looseness = 1 + 0.3 * drift(fromTip / 60, 40 + hair.phase * 9);
    const fromClump = hair.distance * shape.clumpWidth * looseness;
    const across =
      thickness * (gathering * Math.sin(lockAngle) + fromClump * Math.sin(clumpAngle)) +
      hair.flyaway * TIP_OPENING * (1 - point.fullness) ** 2;
    const shift = thickness * (gathering * Math.cos(lockAngle) + fromClump * Math.cos(clumpAngle));

    const along = radius * (shape.lean * sine + shape.meander * Math.sin(2 * turn)) + shift;
    const height = -radius * Math.cos(turn) + across;
    const slopeLength = Math.hypot(1, slope);

    // A luz vem de cima: bate no alto da curva, na face de cima da mecha e na de cada gomo.
    const crest = (0.5 + 0.5 * Math.cos(turn - 0.35 - hair.light * 0.35)) ** 2.2;
    const lockTop = clamp(-across / (thickness * 1.2), -1, 1);
    const clumpTop = -Math.sin(clumpAngle) * Math.min(hair.distance, 1);
    const light = isCoily
      ? 0.34 +
        0.17 * crest +
        0.2 * lockTop +
        0.16 * clumpTop +
        0.12 * (clump.tone + Math.cos(lockAngle))
      : 0.34 + 0.4 * crest + 0.1 * lockTop + 0.08 * clumpTop + (loops ? 0.17 * sine : 0);

    visit(
      (point.x + (along - height * slope) / slopeLength) * scale,
      (point.sway + (along * slope + height) / slopeLength) * scale,
      loops && sine < 0,
      clamp(light + 0.1 * hair.tone, 0, 1),
    );
  }
}

/** O que os fios de um gomo têm em comum. */
function readClump(index: number, { disorder, clumpDistance }: LockShape) {
  const random = (salt: number) => steadyRandom(index * 3.7 + salt) * 2 - 1;
  return {
    angle: (index / CLUMPS) * FULL_TURN,
    // Um gomo fica no miolo; os outros, em volta dele.
    distance: index === 0 ? 0 : clumpDistance,
    phase: random(40) * disorder,
    stretch: random(41) * disorder * 0.03,
    tone: random(42),
  };
}
