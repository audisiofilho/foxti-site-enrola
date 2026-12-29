// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { Page } from '@playwright/test';
import { expect, test } from './salao';

const dialog = (page: Page) => page.getByRole('dialog');
const firstConfirmed = (page: Page) => page.getByRole('button', { name: /Confirmado$/ }).first();

test('leva o atendimento de confirmado a concluído, sem volta', async ({ page }) => {
  await page.goto('painel');
  await firstConfirmed(page).click();
  await dialog(page).getByRole('button', { name: 'Chegou' }).click();
  await dialog(page).getByRole('button', { name: 'Começar o atendimento' }).click();
  await dialog(page).getByRole('button', { name: 'Concluir' }).click();
  await expect(dialog(page)).toContainText('Concluído.');
  await expect(dialog(page).getByRole('button', { name: 'Remarcar' })).toHaveCount(0);
  await expect(dialog(page).getByRole('button', { name: 'Voltar para a espera' })).toHaveCount(0);
});

test('quem cancela abre espaço, e a lista de espera preenche', async ({ page }) => {
  await page.goto('painel/encaixes');
  const opening = page.getByRole('region').or(page.locator('section')).filter({
    hasText: 'pessoas da lista cabem aqui',
  });
  const candidate = opening.first().getByRole('listitem').first();
  const name = await candidate.getByRole('heading').innerText();
  await candidate.getByRole('button', { name: 'Ver a mensagem' }).click();
  await expect(candidate).toContainText('Abriu um horário do jeito que você pediu');
  await expect(candidate.getByRole('link', { name: 'Abrir no WhatsApp' })).toHaveAttribute(
    'href',
    /^https:\/\/wa\.me\/\?text=/,
  );
  await candidate.getByRole('button', { name: /^Marcar às/ }).click();
  await expect(page.getByText(new RegExp(`^Marcado: ${name}`))).toBeVisible();

  await page.goto('painel');
  await expect(page.getByRole('button', { name: new RegExp(name) })).toBeVisible();
});

test('lembrete mandado sai da conta e a próxima mensagem abre', async ({ page }) => {
  await page.goto('painel/lembretes');
  const left = page.getByText(/Falta avisar \d+\./);
  const before = await left.innerText();
  await page.getByRole('button', { name: 'Já avisei de outro jeito' }).click();
  await expect(left).not.toHaveText(before);
  await expect(page.getByRole('link', { name: 'Abrir no WhatsApp' })).toHaveCount(1);
});

test('preço novo no painel aparece na hora no site', async ({ page, context }) => {
  const site = await context.newPage();
  await site.goto('');
  await expect(site.getByRole('status').first()).toContainText('110');

  await page.goto('painel/salao');
  await page.getByText('Corte com finalização').first().click();
  await page.getByLabel('Curto', { exact: true }).first().fill('200');
  await page.getByRole('button', { name: 'Guardar' }).first().click();
  await expect(page.getByText(/guardado\. O site já mostra assim/)).toBeVisible();
  await expect(site.getByRole('status').first()).toContainText('220');
});

test('marca pela recepção só onde o atendimento cabe', async ({ page }) => {
  await page.goto('painel?dia=2027-01-05');
  await page
    .getByRole('button', { name: /^Livre.*com Luzia/ })
    .first()
    .press('Enter');
  await dialog(page).getByRole('textbox', { name: 'Cliente' }).fill('jaquel');
  await dialog(page)
    .getByRole('button', { name: /Jaqueline Moura/ })
    .click();
  await dialog(page).getByRole('checkbox', { name: 'Acerto de franja' }).check();
  await dialog(page)
    .getByRole('button', { name: /^Marcar às/ })
    .click();
  await expect(page.getByText(/^Marcado: Jaqueline Moura/)).toBeVisible();
  await expect(page.getByRole('button', { name: /Jaqueline Moura/ })).toBeVisible();
});

test('horário bloqueado some do site', async ({ page }) => {
  await page.goto('painel?dia=2027-01-05');
  await page
    .getByRole('button', { name: /^Livre.*com Luzia/ })
    .first()
    .press('Enter');
  await dialog(page).getByRole('radio', { name: 'Bloquear' }).check();
  await dialog(page).getByLabel('Motivo').fill('Curso');
  const starts = await dialog(page).getByLabel('Começa').locator('option:checked').innerText();
  await dialog(page).getByRole('button', { name: 'Bloquear o horário' }).click();
  await expect(page.getByText('Bloqueado. O site já não oferece esse horário.')).toBeVisible();

  await page.goto('marcar?servicos=franja&com=luzia');
  await page.getByRole('radio', { name: /terça, 5 de janeiro/ }).check();
  await expect(page.getByRole('radio', { name: starts, exact: true })).toHaveCount(0);
});

test('recomeçar a demonstração desfaz o que foi mexido', async ({ page, isMobile }) => {
  await page.goto('painel/salao');
  await page.getByRole('radio', { name: 'Regras' }).check();
  await page.getByLabel('Agenda aberta até').selectOption('15 dias');
  await expect(page.getByLabel('Agenda aberta até')).toHaveValue('15');
  if (isMobile) await page.getByRole('button', { name: 'Mais' }).click();
  await page.getByRole('button', { name: 'Recomeçar a demonstração' }).click();
  await expect(page.getByLabel('Agenda aberta até')).toHaveValue('45');
});
