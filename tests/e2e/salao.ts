// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { expect, test as base, type Page } from '@playwright/test';

/** Quarta-feira, 14h20 em Fortaleza: o salão cheio, com passado e futuro no mesmo dia. */
export const WEDNESDAY_AFTERNOON = '2026-12-30T14:20:00-03:00';

/** Todo teste falha se a página der erro no console ou pedir qualquer coisa a servidor de fora. */
export const test = base.extend({
  context: async ({ context }, use) => {
    const problems: string[] = [];
    context.on('page', (page) => watch(page, problems));
    await context.clock.install({ time: new Date(WEDNESDAY_AFTERNOON) });
    await use(context);
    expect(problems).toEqual([]);
  },
});

export { expect };

function watch(page: Page, problems: string[]): void {
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('request', (request) => {
    const url = request.url();
    const isLocal = /^(http:\/\/localhost|data:|blob:)/.test(url);
    if (!isLocal) problems.push(`Pedido a servidor de fora: ${url}`);
  });
}

export interface Booked {
  code: string;
  time: string;
}

/** Marca o primeiro horário oferecido, do jeito que uma pessoa faria. */
export async function bookFirstTime(page: Page, serviceId = 'corte'): Promise<Booked> {
  await page.goto(`marcar?servicos=${serviceId}`);
  await page.getByRole('button', { name: 'Continuar' }).click();
  await chooseFirstTime(page);
  await page.getByRole('button', { name: 'Preencher com dados de teste' }).click();
  await page.getByRole('button', { name: 'Marcar horário' }).click();
  await expect(page.getByRole('heading', { name: 'Marcado' })).toBeVisible();
  return readTicket(page);
}

export async function chooseFirstTime(page: Page): Promise<void> {
  await timesOf(page).first().check();
}

/** Os horários do dia aberto na tela, sem os dias. */
export function timesOf(page: Page) {
  return page.getByRole('radio', { name: /^\d{1,2}h/ });
}

export async function readTicket(page: Page): Promise<Booked> {
  const code = await page.getByText('Seu código').locator('..').getByRole('strong').innerText();
  const time = await page
    .getByText(/^até \d/)
    .locator('..')
    .innerText();
  return { code: code.replace(/\s/g, ''), time: time.split(' ')[0] ?? '' };
}
