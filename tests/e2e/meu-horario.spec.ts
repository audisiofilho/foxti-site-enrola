// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { bookFirstTime, expect, readTicket, test, timesOf } from './salao';

test('acha pelo código, remarca e cancela', async ({ page }) => {
  await page.goto('marcar?servicos=franja');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('radio', { name: /terça, 5 de janeiro$/ }).check();
  await timesOf(page).first().check();
  await page.getByRole('button', { name: 'Preencher com dados de teste' }).click();
  await page.getByRole('button', { name: 'Marcar horário' }).click();
  await expect(page.getByRole('heading', { name: 'Marcado' })).toBeVisible();
  const { code, time } = await readTicket(page);

  await page.goto('meu-horario');
  await page.getByLabel('Código da marcação').fill(code.toLowerCase());
  await page.getByRole('button', { name: 'Achar o meu horário' }).click();
  await page.getByRole('button', { name: 'Remarcar', exact: true }).click();
  await timesOf(page).last().check();
  await page.getByRole('button', { name: /^Remarcar para/ }).click();
  await expect(page.getByText(/^Remarcado para/)).toBeVisible();
  expect((await readTicket(page)).time).not.toBe(time);

  await page.getByRole('button', { name: 'Cancelar o horário' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar o horário' }).click();
  await expect(page.getByText('Cancelado. O horário já voltou para a agenda.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remarcar', exact: true })).toHaveCount(0);
});

test('depois do prazo, manda falar com o salão', async ({ page }) => {
  await page.goto('painel/salao');
  await page.getByRole('radio', { name: 'Regras' }).check();
  await page.getByLabel('Prazo para remarcar e cancelar').selectOption('48h');

  const { code } = await bookFirstTime(page, 'franja');
  await page.goto(`meu-horario?codigo=${code}`);
  await expect(page.getByText(/Fale com o salão: \(88\) 90000-0000/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remarcar', exact: true })).toHaveCount(0);
});

test('código que não existe explica o que conferir', async ({ page }) => {
  await page.goto('meu-horario?codigo=ZZZ999');
  await expect(page.getByRole('alert')).toContainText('Não achamos esse código');
  await page.getByRole('button', { name: 'Digitar outro código' }).click();
  await page.getByLabel('Código da marcação').fill('123');
  await page.getByRole('button', { name: 'Achar o meu horário' }).click();
  await expect(page.getByText('O código tem seis letras e números, como K7M 4XQ.')).toBeVisible();
});

test('entrega o convite de calendário com a hora certa', async ({ page }) => {
  await bookFirstTime(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Salvar no calendário' }).click();
  expect((await download).suggestedFilename()).toBe('enrola.ics');
  const google = page.getByRole('link', { name: 'Abrir no Google Agenda' });
  await expect(google).toHaveAttribute('href', /ctz=America%2FFortaleza/);
});
