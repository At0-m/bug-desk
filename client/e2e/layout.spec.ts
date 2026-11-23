import { expect, test } from '@playwright/test';
import { makeTicket, mockTicketsApi, ok, ticketsBody } from './support/api';
import { bugDesk } from './support/page';

test('длинные строки переносятся, ID и приоритет видны без горизонтального скролла', async ({ page }) => {
  await mockTicketsApi(page, { get: [ok(ticketsBody([
    makeTicket({ id: 123456789, title: 'ОченьДлинноеНазваниеБезПробелов'.repeat(3), description: 'Описание '.repeat(50), priority: 'high' }),
    makeTicket({ id: 2, priority: 'medium' }), makeTicket({ id: 1, priority: 'low' }),
  ]))] });
  await page.goto('/');
  const ui = bugDesk(page);
  await expect(ui.rows).toHaveCount(3);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(ui.openButton).toHaveCount(1);
  for (const text of ['BUG-123456789', 'Приоритет: Высокий', 'Приоритет: Средний', 'Приоритет: Низкий']) {
    await expect(ui.queue.getByText(text, { exact: true })).toBeVisible();
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
  const row = ui.rows.first();
  const heading = await row.getByRole('heading').boundingBox();
  const id = await row.getByText('BUG-123456789').boundingBox();
  const priority = await row.getByText('Приоритет: Высокий', { exact: true }).boundingBox();
  expect(heading && id && priority).toBeTruthy();
  expect(id!.y).toBeGreaterThanOrEqual(heading!.y + heading!.height);
  expect(Math.abs(id!.x - heading!.x)).toBeLessThan(1);
  if (page.viewportSize()!.width < 560) {
    expect(priority!.y).toBeGreaterThanOrEqual(heading!.y + heading!.height);
    expect(priority!.x).toBeGreaterThan(id!.x + id!.width);
  } else {
    expect(Math.abs(priority!.y - heading!.y)).toBeLessThan(2);
    expect(priority!.x).toBeGreaterThan(heading!.x);
  }
});

test('в низком окне ошибки прокручиваются, кнопки формы доступны', async ({ page }) => {
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 480 });
  const calls = await mockTicketsApi(page, { get: [ok(ticketsBody([]))] });
  await page.goto('/');
  const ui = bugDesk(page);
  await ui.openButton.click();
  await ui.submit.click();
  await expect(ui.title).toHaveAccessibleDescription('Введите название.');
  for (const button of [ui.cancel, ui.submit]) {
    await expect(button).toBeInViewport();
    const bounds = await button.boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(480);
  }
  expect(await ui.dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(calls.posts).toHaveLength(0);
  await ui.cancel.click();
  await expect(ui.openButton).toBeFocused();
});

test('Tab и Shift+Tab удерживают фокус внутри диалога', async ({ page }) => {
  await mockTicketsApi(page, { get: [ok(ticketsBody([]))] });
  await page.goto('/');
  const ui = bugDesk(page);
  await ui.openButton.click();
  await expect(ui.title).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(ui.submit).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(ui.title).toBeFocused();
});
