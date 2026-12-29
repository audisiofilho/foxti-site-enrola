// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

/** Número de 0 a 1 que parece sorteado, mas é sempre o mesmo para o mesmo índice. */
export function steadyRandom(index: number): number {
  const wave = Math.sin(index * 127.1 + 11.7) * 43758.5453;
  return wave - Math.floor(wave);
}

/** Variação suave entre -1 e 1 ao longo de uma distância. `seed` separa uma variação da outra. */
export function drift(distance: number, seed: number): number {
  const index = Math.floor(distance);
  const amount = distance - index;
  const from = steadyRandom(index + seed * 57) * 2 - 1;
  const to = steadyRandom(index + 1 + seed * 57) * 2 - 1;
  return from + (to - from) * amount * amount * (3 - 2 * amount);
}
