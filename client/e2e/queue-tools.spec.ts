import { expect, test } from '@playwright/test';
import { mockTicketsApi, makeTicket, ticketsBody, ok } from './support/api';
import { bugDesk } from './support/page';

const report = makeTicket({ id: 43, title: 'Экспорт отчёта', description: 'Таблица теряет период.', priority: 'high', createdAt: '2026-11-21T12:30:00Z' });
test.beforeEach(async ({ page }) => {
  await mockTicketsApi(page, { get: [ok(ticketsBody([report,
    makeTicket({ id: 42, title: 'Новый период', priority: 'low' }),
    makeTicket({ id: 41, title: 'Проверка меню', priority: 'medium' }),
  ]))] });
  await page.goto('/');
});

test('поиск по названию, описанию и BUG-ID сочетается с приоритетом', async ({ page }) => {
  const { rows } = bugDesk(page);
  const query = page.getByRole('textbox', { name: 'Найти баг-репорт' });
  await query.fill(' ПЕРИОД ');
  await expect(rows).toHaveCount(2);
  const high = page.getByRole('button', { name: /Высокий\s*1/ });
  await high.click();
  await expect(high).toHaveAttribute('aria-pressed', 'true');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText(report.title);
  await query.fill('bug-42');
  await expect(page.getByText('Ничего не найдено')).toBeVisible();
  await page.getByRole('button', { name: 'Очистить поиск' }).click();
  await expect(rows).toHaveCount(1);
  await expect(query).toBeFocused();
  await query.fill('bug-42');
  await page.getByRole('button', { name: 'Сбросить фильтры' }).click();
  await expect(rows).toHaveCount(3);
  await expect(query).toHaveValue('');
  await query.fill('bug-42');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Новый период');
});

test('детали показывают данные заявки и возвращают фокус по Escape', async ({ page }) => {
  const opener = page.getByRole('button', { name: report.title });
  await opener.focus();
  await opener.press('Enter');
  const details = page.getByRole('dialog', { name: report.title });
  await expect(details).toContainText('BUG-43');
  await expect(details).toContainText(report.description);
  await expect(details).toContainText('Приоритет: Высокий');
  await expect(details.locator('time')).toHaveAttribute('datetime', report.createdAt);
  await expect(details.locator('time')).toContainText('2026');
  const bounds = await details.boundingBox();
  const viewport = page.viewportSize()!;
  expect(Math.round(bounds!.x + bounds!.width)).toBe(viewport.width);
  expect(Math.round(bounds!.height)).toBe(viewport.height);
  expect(bounds!.width).toBe(viewport.width < 560 ? viewport.width : 460);
  await page.keyboard.press('Escape');
  await expect(details).toBeHidden();
  await expect(opener).toBeFocused();
});
