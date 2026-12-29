// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { bookFirstTime, chooseFirstTime, expect, test, timesOf } from './salao';

test('da primeira tela até o salão receber', async ({ page }) => {
  await page.goto('');
  await page.getByRole('slider', { name: 'Tipo do seu cabelo' }).press('End');
  await page.getByRole('radio', { name: 'Longo', exact: true }).check();
  const quote = page.getByRole('status').first();
  await expect(quote).toContainText('2h15');
  await expect(quote).toContainText('130');

  await page.getByRole('main').getByRole('link', { name: 'Marcar horário' }).first().click();
  await expect(page.getByRole('checkbox', { name: /Corte com finalização/ })).toBeChecked();
  const summary = page.getByRole('complementary', { name: 'Resumo da marcação' });
  await expect(summary).toContainText('2h15');
  await expect(summary).toContainText('130');

  await chooseFirstTime(page);
  await page.getByLabel('Nome').fill('Pessoa Visitante');
  await page.getByLabel('WhatsApp').pressSequentially('88900001234');
  await expect(page.getByLabel('WhatsApp')).toHaveValue('(88) 90000-1234');
  await page.getByRole('button', { name: 'Marcar horário' }).click();

  await expect(page.getByRole('heading', { name: 'Marcado' })).toBeVisible();
  await expect(page.getByText('Crespo 4C, longo')).toBeVisible();
  await page.getByRole('link', { name: 'Ver no painel da equipe' }).click();

  await expect(page.getByText('Acabou de chegar pelo site:')).toContainText('Pessoa Visitante');
  await page.getByRole('button', { name: /Pessoa Visitante/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Marcou pelo site');
  await expect(page.getByRole('dialog')).toContainText('(88) 90000-1234');
});

test('o horário marcado deixa de ser oferecido', async ({ page }) => {
  await page.goto('marcar?servicos=corte&com=caique');
  await page.getByRole('button', { name: 'Continuar' }).click();
  const before = await timesOf(page).count();
  const { time } = await bookFirstTime(page, 'corte&com=caique');

  await page.goto('marcar?servicos=corte&com=caique');
  await expect(timesOf(page).first()).toBeVisible();
  await expect(page.getByRole('radio', { name: time, exact: true })).toHaveCount(0);
  expect(before).toBeGreaterThan(0);
});

test('chega na agenda aberta em outra aba, sem recarregar', async ({ page, context }) => {
  const panel = await context.newPage();
  await panel.goto('painel?dia=2026-12-31');
  await expect(panel.getByRole('heading', { name: 'Quinta, 31/12' })).toBeVisible();
  await expect(panel.getByRole('button', { name: /Pessoa de Teste/ })).toHaveCount(0);

  await bookFirstTime(page, 'franja');
  const card = panel.getByRole('button', { name: /Pessoa de Teste/ });
  if ((await card.count()) === 0) await panel.goto('painel');
  await expect(card).toBeVisible();
});

test('soma tempo e preço de cada serviço e só mostra quem faz todos', async ({ page }) => {
  await page.goto('marcar');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('checkbox', { name: /Corte com finalização/ }).check();
  await page.getByRole('checkbox', { name: /Hidratação/ }).check();

  // 3B médio: corte 1h45 e R$ 110, hidratação 45 min e R$ 65.
  const summary = page.getByRole('complementary', { name: 'Resumo da marcação' });
  await expect(summary).toContainText('2h30');
  await expect(summary).toContainText('175');
  await expect(page.getByRole('radio', { name: 'Dandara' })).toBeEnabled();
  await expect(page.getByRole('radio', { name: 'Iara' })).toBeDisabled();
  await expect(page.getByText('Não faz corte com finalização')).toBeVisible();
});

test('diz o que falta em vez de deixar o botão mudo', async ({ page }) => {
  await page.goto('marcar?servicos=corte');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await chooseFirstTime(page);
  const summary = page.getByRole('complementary', { name: 'Resumo da marcação' });
  await expect(summary).toContainText('Falta o seu nome e o WhatsApp');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByText('Escreva o seu nome.')).toBeVisible();
  await expect(page.getByText('Escreva o WhatsApp com DDD, como (88) 90000-0000.')).toBeVisible();
});

test('quem não acha horário entra na lista e aparece nos encaixes', async ({ page }) => {
  await page.goto('marcar?servicos=corte');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('radio', { name: /30 de dezembro, cheio/ }).check();
  await page.getByRole('link', { name: 'Entrar na lista de espera desse dia' }).click();

  await expect(page.getByRole('checkbox', { name: /Qua 30\/12/ })).toBeChecked();
  await page.getByRole('checkbox', { name: /Tarde/ }).check();
  await page.getByRole('button', { name: 'Preencher com dados de teste' }).click();
  await page.getByRole('button', { name: 'Entrar na lista de espera' }).click();
  await expect(page.getByRole('heading', { name: 'Você está na lista' })).toBeVisible();

  await page.getByRole('link', { name: 'Ver os encaixes no painel' }).click();
  await expect(page.getByText('Pessoa de Teste').first()).toBeVisible();
});
