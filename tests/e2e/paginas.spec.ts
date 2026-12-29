// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import AxeBuilder from '@axe-core/playwright';
import pages from '../../src/pages.json' with { type: 'json' };
import { expect, test } from './salao';

const NARROWEST_PHONE = { width: 360, height: 740 };

for (const { path, title } of pages) {
  test(`${path} abre direto pelo endereço, acessível e sem rolagem lateral`, async ({
    page,
    isMobile,
  }) => {
    if (isMobile) await page.setViewportSize(NARROWEST_PHONE);
    await page.goto(`.${path}`);
    await expect(page).toHaveTitle(title);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);

    const { violations } = await new AxeBuilder({ page }).analyze();
    const serious = violations.filter(
      ({ impact }) => impact === 'serious' || impact === 'critical',
    );
    expect(serious.map(({ id, nodes }) => `${id}: ${nodes[0]?.html ?? ''}`)).toEqual([]);
  });
}

test('endereço que não existe mostra a saída', async ({ page }) => {
  await page.goto('nao-existe');
  await expect(page.getByRole('heading', { name: 'Aqui a gente enrolou' })).toBeVisible();
  await page.getByRole('link', { name: 'Ir para o início' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('A gente só enrola o cabelo');
});

test('a hora é sempre a do salão, mesmo com o aparelho em outro fuso', async ({ page }) => {
  await page.goto('painel');
  await expect(page.getByText('No salão agora: quarta, 14h20')).toBeVisible();
});
