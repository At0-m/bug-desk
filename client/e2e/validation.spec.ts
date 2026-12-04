import { expect, test } from '@playwright/test';
import { mockTicketsApi, ok, ticketsBody, type ApiCalls } from './support/api';
import { bugDesk, captureEvidence } from './support/page';

let calls: ApiCalls;

test.beforeEach(async ({ page }) => {
  calls = await mockTicketsApi(page, { get: [ok(ticketsBody([]))] });
  await page.goto('/');
  await bugDesk(page).openButton.click();
});

test('пустые обязательные поля: сообщения видны, фокус на первом ошибочном, POST нет', async ({ page }) => {
  const ui = bugDesk(page);
  await ui.submit.click();

  await expect(ui.dialog.getByText('Введите название.')).toBeVisible();
  await expect(ui.dialog.getByText('Введите описание.')).toBeVisible();
  await expect(ui.title).toHaveAccessibleDescription('Введите название.');
  await expect(ui.description).toHaveAccessibleDescription('Введите описание.');
  await expect(ui.title).toBeFocused();
  expect(calls.posts).toHaveLength(0);
  await captureEvidence(page, 'validation-required');
});

test('пробелы не считаются вводом', async ({ page }) => {
  const ui = bugDesk(page);
  await ui.title.fill('     ');
  await ui.title.press('Enter');
  await expect(ui.title).toHaveAccessibleDescription('Введите название.');
  await expect(ui.title).toBeFocused();
  expect(calls.posts).toHaveLength(0);
});

test('слишком короткий ввод: сообщения о длине, фокус на первом ошибочном поле, POST нет', async ({ page }) => {
  const ui = bugDesk(page);
  await ui.title.fill('Баг');
  await ui.description.fill('Коротко');
  await ui.title.press('Enter');

  await expect(ui.dialog.getByText('Название должно содержать от 5 до 100 символов.')).toBeVisible();
  await expect(ui.dialog.getByText('Описание должно содержать от 10 до 500 символов.')).toBeVisible();
  await expect(ui.title).toBeFocused();

  // Исправили название — фокус уходит на следующее ошибочное поле.
  await ui.title.fill('Баг в фильтре');
  await ui.title.press('Enter');
  await expect(ui.dialog.getByText('Название должно содержать от 5 до 100 символов.')).toBeHidden();
  await expect(ui.description).toBeFocused();
  await expect(ui.description).toHaveAccessibleDescription('Описание должно содержать от 10 до 500 символов.');
  expect(calls.posts).toHaveLength(0);
});
