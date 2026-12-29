// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { shapeAt } from './shapes';
import { createHairs, paintStrand } from './strand-painter';
import { traceCurl } from './trace';

export interface StrandPose {
  /** Posição na escala de curvatura, de 0 (2A) a 8 (4C). Aceita meio-termo. */
  position: number;
  /** Parte da largura que a mecha ocupa. Acima de 1, a ponta sai pela borda. */
  reach: number;
}

/** Altura da mecha nas unidades do desenho, com folga para a volta mais alta. */
const DRAWING_HEIGHT = 176;
/** A raiz fica fora da tela, para a mecha parecer vir de alguém. */
const ROOT_OUTSIDE = 30;
const TIP_LENGTH = 110;
/** A ponta sempre termina descendo pela frente, em gancho. As voltas novas entram pela raiz. */
const TIP_TURN = Math.PI * 0.72;
const LARGEST_PIXEL_RATIO = 2;
const LONGEST_FRAME_S = 1 / 30;
const FIRST_POSE: StrandPose = { position: 0, reach: 0 };

const THIN_LOCK = createHairs(13);
const THICK_LOCK = createHairs(17);

/** Uma mola: puxa o valor até o alvo, passa um pouco e assenta, como cacho quando a gente solta. */
class Spring {
  value: number;
  target: number;
  #velocity = 0;
  readonly #stiffness: number;
  readonly #damping: number;

  constructor(value: number, stiffness: number, damping: number) {
    this.value = value;
    this.target = value;
    this.#stiffness = stiffness;
    this.#damping = damping;
  }

  get isResting(): boolean {
    return Math.abs(this.target - this.value) < 0.0005 && Math.abs(this.#velocity) < 0.0005;
  }

  advance(seconds: number): void {
    const pull = (this.target - this.value) * this.#stiffness - this.#velocity * this.#damping;
    this.#velocity += pull * seconds;
    this.value += this.#velocity * seconds;
  }

  jump(): void {
    this.value = this.target;
    this.#velocity = 0;
  }
}

/** Desenha a mecha em um canvas e só gasta quadro enquanto ela se mexe. */
export class StrandAnimation {
  readonly #canvas: HTMLCanvasElement;
  readonly #context: CanvasRenderingContext2D;
  readonly #isStill: boolean;
  readonly #position = new Spring(FIRST_POSE.position, 150, 15);
  readonly #reach = new Spring(FIRST_POSE.reach, 60, 14);
  readonly #sizeObserver: ResizeObserver;
  #frame = 0;
  #lastFrameAt = 0;

  constructor(canvas: HTMLCanvasElement, { isStill }: { isStill: boolean }) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Este navegador não desenha em canvas.');
    this.#canvas = canvas;
    this.#context = context;
    this.#isStill = isStill;
    this.#sizeObserver = new ResizeObserver(() => this.#fitToScreen());
    this.#sizeObserver.observe(canvas);
  }

  aimAt({ position, reach }: StrandPose): void {
    this.#position.target = position;
    this.#reach.target = reach;
    if (this.#isStill) {
      this.#position.jump();
      this.#reach.jump();
      this.#paint();
    } else if (this.#frame === 0) {
      this.#lastFrameAt = performance.now();
      this.#frame = requestAnimationFrame(this.#step);
    }
  }

  stop(): void {
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
    this.#sizeObserver.disconnect();
  }

  readonly #step = (time: number) => {
    const seconds = Math.min(Math.max(0, (time - this.#lastFrameAt) / 1000), LONGEST_FRAME_S);
    this.#lastFrameAt = time;
    for (const spring of [this.#position, this.#reach]) spring.advance(seconds);

    const isResting = this.#position.isResting && this.#reach.isResting;
    if (isResting) {
      this.#position.jump();
      this.#reach.jump();
    }
    this.#paint();
    this.#frame = isResting ? 0 : requestAnimationFrame(this.#step);
  };

  #fitToScreen(): void {
    const { width, height } = this.#canvas.getBoundingClientRect();
    const ratio = this.#pixelRatio;
    this.#canvas.width = Math.round(width * ratio);
    this.#canvas.height = Math.round(height * ratio);
    this.#paint();
  }

  get #pixelRatio(): number {
    return Math.min(window.devicePixelRatio, LARGEST_PIXEL_RATIO);
  }

  #paint(): void {
    const context = this.#context;
    const ratio = this.#pixelRatio;
    const width = this.#canvas.width / ratio;
    const height = this.#canvas.height / ratio;
    const scale = height / DRAWING_HEIGHT;
    const length = Math.max(0, this.#reach.value) * width + ROOT_OUTSIDE * scale;

    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    if (this.#reach.value <= 0.001 || scale === 0) return;

    const shape = shapeAt(this.#position.value);
    const points = traceCurl(shape, {
      length,
      scale,
      closeOver: TIP_LENGTH * scale,
      endTurn: TIP_TURN,
    });
    context.translate(-ROOT_OUTSIDE * scale, height / 2);
    paintStrand(context, points, shape, {
      scale,
      hairs: scale > 1.3 ? THICK_LOCK : THIN_LOCK,
      ground: getComputedStyle(this.#canvas).backgroundColor,
    });
  }
}
