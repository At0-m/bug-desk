import { expect, test } from '@playwright/test';
import { created, gate, makeTicket, mockTicketsApi, ok, ticketsBody } from './support/api';
import { bugDesk, captureEvidence } from './support/page';

test('пользователь создаёт баг-репорт и видит новый BUG-ID первым в очереди', async ({ page }) => {
  const newTicket = makeTicket({
    id: 103,
    title: 'Фильтр сбрасывается после обновления',
    description: 'После F5 пропадает выбранный период отчёта.',
    priority: 'high',
  });
  const calls = await mockTicketsApi(page, {
    get: [ok(ticketsBody([makeTicket({ id: 102 }), makeTicket({ id: 101 })]))],
    post: [created(newTicket)],
  });
  const ui = bugDesk(page);
  await page.goto('/');
  await expect(ui.rows).toHaveCount(2);
  const query = page.getByRole('textbox', { name: 'Найти баг-репорт' });
  await query.fill('bug-101');
  await page.getByRole('button', { name: /^Средний/ }).click();
  await expect(ui.rows).toHaveCount(1);

  await ui.openButton.click();
  // Пробелы по краям: клиент отправляет обрезанные значения, как ожидает API.
  await ui.title.fill('  Фильтр сбрасывается после обновления ');
  await ui.description.fill('После F5 пропадает выбранный период отчёта.  ');
  await ui.priority.selectOption({ label: 'Высокий' });
  await ui.submit.click();

  await expect(ui.dialog).toBeHidden();
  await expect(ui.openButton).toBeFocused();
  await expect(ui.successStatus).toHaveText('Баг-репорт BUG-103 создан и добавлен в очередь.');
  await expect(ui.rows).toHaveCount(3);
  await expect(ui.rows.first()).toContainText('BUG-103');
  await expect(ui.rows.first()).toContainText('Фильтр сбрасывается после обновления');
  await expect(ui.rows.first()).toContainText('Высокий');
  await expect(ui.rows.nth(1)).toContainText('BUG-102');
  await expect(ui.queue.getByLabel('Всего баг-репортов: 3')).toHaveText('3');
  await expect(query).toHaveValue('');
  await expect(page.getByRole('button', { name: /^Все/ })).toHaveAttribute('aria-pressed', 'true');

  expect(calls.posts).toEqual([
    {
      title: 'Фильтр сбрасывается после обновления',
      description: 'После F5 пропадает выбранный период отчёта.',
      priority: 'high',
    },
  ]);
});

test('повторные действия во время POST не отправляют второй запрос', async ({ page }) => {
  const response = gate();
  const calls = await mockTicketsApi(page, {
    get: [ok(ticketsBody([]))],
    post: [created(makeTicket({ id: 1, title: 'Двойной клик по кнопке' }), response.promise)],
  });
  const ui = bugDesk(page);
  await page.goto('/');
  await expect(ui.queue.getByText('Баг-репортов пока нет')).toBeVisible();

  await ui.openButton.click();
  await ui.title.fill('Двойной клик по кнопке');
  await ui.description.fill('Второй клик не должен создать дубликат.');

  // Двойной клик и Enter в поле — быстрые повторные действия пользователя.
  await ui.submit.dblclick();
  // Ещё несколько отправок в том же такте, до перерисовки React: проверяет синхронный guard.
  await ui.dialog.evaluate((dialog) => {
    const form = dialog.querySelector('form')!;
    form.requestSubmit();
    form.requestSubmit();
  });
  await page.keyboard.press('Enter');

  await expect(ui.dialog.getByRole('status')).toHaveText('Создаём баг-репорт…');
  await expect(ui.submit).toHaveText('Отправляем…');
  await expect(ui.submit).toBeDisabled();
  await expect(ui.title).toBeDisabled();
  // Escape во время запроса не закрывает диалог.
  await page.keyboard.press('Escape');
  await expect(ui.dialog).toBeVisible();
  expect(calls.posts).toHaveLength(1);
  await captureEvidence(page, 'post-pending');

  response.release();
  await expect(ui.dialog).toBeHidden();
  await expect(ui.openButton).toBeFocused();
  await expect(ui.successStatus).toContainText('BUG-1');
  await expect(ui.rows).toHaveCount(1);
  await expect(ui.rows.first()).toContainText('Двойной клик по кнопке');
  expect(calls.posts).toHaveLength(1);
});
