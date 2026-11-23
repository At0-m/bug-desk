import { expect, test } from '@playwright/test';
import { errorBody, fail, gate, makeTicket, mockTicketsApi, networkError, ok, ticketsBody } from './support/api';
import { bugDesk, captureEvidence } from './support/page';

test('показывает загрузку, затем очередь в порядке ответа API', async ({ page }) => {
  const response = gate();
  await mockTicketsApi(page, {
    get: [
      ok(
        ticketsBody([
          makeTicket({ id: 12, title: 'Экспорт сбрасывает фильтр', priority: 'high' }),
          makeTicket({ id: 11, title: 'Список прыгает после обновления', priority: 'low' }),
        ]),
        response.promise,
      ),
    ],
  });
  const ui = bugDesk(page);
  await page.goto('/');

  await expect(ui.queue.getByRole('status')).toHaveText('Загружаем очередь…');
  await expect(ui.rows).toHaveCount(0);
  await captureEvidence(page, 'queue-loading');

  response.release();
  await expect(ui.queue.getByRole('status')).toBeHidden();
  await expect(ui.rows).toHaveCount(2);
  await expect(ui.rows.nth(0)).toContainText('BUG-12');
  await expect(ui.rows.nth(0)).toContainText('Экспорт сбрасывает фильтр');
  await expect(ui.rows.nth(0)).toContainText('Высокий');
  await expect(ui.rows.nth(1)).toContainText('BUG-11');
  await expect(ui.rows.nth(1)).toContainText('Низкий');
});

test('пустая очередь показывает состояние и доступное создание', async ({ page }) => {
  await mockTicketsApi(page, { get: [ok(ticketsBody([]))] });
  const ui = bugDesk(page);
  await page.goto('/');

  await expect(ui.queue.getByText('Баг-репортов пока нет')).toBeVisible();
  await expect(ui.openButton).toBeVisible();
  await expect(ui.openButton).toBeEnabled();
  await expect(ui.rows).toHaveCount(0);
});

test('ошибка GET показывает сообщение, повтор загружает очередь', async ({ page }) => {
  const api = await mockTicketsApi(page, { get: [fail(500, errorBody())] });
  const ui = bugDesk(page);
  await page.goto('/');

  const alert = ui.queue.getByRole('alert');
  await expect(alert).toContainText('Не удалось загрузить очередь.');
  await expect(ui.rows).toHaveCount(0);
  await captureEvidence(page, 'queue-get-error');

  api.setGetReplies([ok(ticketsBody([makeTicket({ id: 5, title: 'Падает экспорт отчёта' })]))]);
  const getsBeforeRetry = api.get;
  await alert.getByRole('button', { name: 'Повторить' }).click();
  await expect(alert).toBeHidden();
  await expect(ui.rows).toHaveCount(1);
  await expect(ui.rows.first()).toContainText('BUG-5');
  expect(api.get).toBe(getsBeforeRetry + 1);
});

test('сетевая ошибка GET тоже даёт повтор', async ({ page }) => {
  const api = await mockTicketsApi(page, { get: [networkError()] });
  const ui = bugDesk(page);
  await page.goto('/');

  const alert = ui.queue.getByRole('alert');
  await expect(alert).toContainText('Нет связи с сервером.');
  api.setGetReplies([ok(ticketsBody([]))]);
  await alert.getByRole('button', { name: 'Повторить' }).click();
  await expect(ui.queue.getByText('Баг-репортов пока нет')).toBeVisible();
});
