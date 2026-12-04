import { expect, test } from '@playwright/test';
import {
  created,
  errorBody,
  fail,
  makeTicket,
  mockTicketsApi,
  networkError,
  ok,
  ticketsBody,
  validationErrorBody,
} from './support/api';
import { bugDesk, captureEvidence } from './support/page';

const input = {
  title: 'Отчёт не выгружается',
  description: 'Кнопка экспорта не реагирует на нажатие.',
};

test('ошибка POST сохраняет ввод в открытом диалоге, повтор завершается успехом', async ({ page }) => {
  const calls = await mockTicketsApi(page, {
    get: [ok(ticketsBody([]))],
    post: [fail(500, errorBody()), created(makeTicket({ id: 42, ...input, priority: 'low' }))],
  });
  const ui = bugDesk(page);
  await page.goto('/');

  await ui.openButton.click();
  await ui.title.fill(input.title);
  await ui.description.fill(input.description);
  await ui.priority.selectOption('low');
  await ui.submit.click();

  await expect(ui.dialogAlert).toHaveText(
    'Не удалось создать баг-репорт. Данные сохранены в форме. Попробуйте ещё раз.',
  );
  await expect(ui.dialog).toBeVisible();
  await expect(ui.title).toHaveValue(input.title);
  await expect(ui.description).toHaveValue(input.description);
  await expect(ui.priority).toHaveValue('low');
  await expect(ui.submit).toHaveText('Повторить');
  await expect(ui.submit).toBeFocused();
  await expect(ui.rows).toHaveCount(0);
  await captureEvidence(page, 'post-error-input-kept');

  await page.keyboard.press('Enter');
  await expect(ui.dialog).toBeHidden();
  await expect(ui.successStatus).toHaveText('Баг-репорт BUG-42 создан и добавлен в очередь.');
  await expect(ui.rows.first()).toContainText('BUG-42');
  expect(calls.posts).toHaveLength(2);
  expect(calls.posts[1]).toEqual(calls.posts[0]);
});

test('сетевая ошибка POST сообщает об отсутствии связи и сохраняет ввод', async ({ page }) => {
  await mockTicketsApi(page, { get: [ok(ticketsBody([]))], post: [networkError()] });
  const ui = bugDesk(page);
  await page.goto('/');

  await ui.openButton.click();
  await ui.title.fill(input.title);
  await ui.description.fill(input.description);
  await ui.title.press('Enter');

  await expect(ui.dialogAlert).toContainText('Нет связи с сервером.');
  await expect(ui.title).toHaveValue(input.title);
  await expect(ui.description).toHaveValue(input.description);
});

test('серверный 422 показывает сообщение у поля и переводит на него фокус', async ({ page }) => {
  const serverMessage = 'Баг-репорт с таким названием уже есть.';
  const calls = await mockTicketsApi(page, {
    get: [ok(ticketsBody([]))],
    post: [fail(422, validationErrorBody({ description: serverMessage })), created(makeTicket({ id: 9, ...input }))],
  });
  const ui = bugDesk(page);
  await page.goto('/');

  await ui.openButton.click();
  await ui.title.fill(input.title);
  await ui.description.fill(input.description);
  await ui.submit.click();

  await expect(ui.dialog.getByText(serverMessage)).toBeVisible();
  await expect(ui.description).toHaveAccessibleDescription(serverMessage);
  await expect(ui.description).toBeFocused();
  await expect(ui.dialogAlert).toHaveText('Проверьте поля формы.');
  await expect(ui.title).toHaveValue(input.title);
  await expect(ui.title).not.toHaveAccessibleDescription(serverMessage);
  await captureEvidence(page, 'post-422-field-error');

  // Правка поля убирает серверную ошибку, повторная отправка проходит.
  await ui.description.fill('Кнопка экспорта не реагирует на нажатие мышью.');
  await expect(ui.dialog.getByText(serverMessage)).toBeHidden();
  await ui.submit.click();
  await expect(ui.dialog).toBeHidden();
  await expect(ui.rows.first()).toContainText('BUG-9');
  expect(calls.posts).toHaveLength(2);
});
