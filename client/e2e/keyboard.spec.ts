import { expect, test } from '@playwright/test';
import { makeTicket, mockTicketsApi, ok, ticketsBody } from './support/api';
import { bugDesk, expectVisibleFocus } from './support/page';

test.beforeEach(async ({ page }) => {
  await mockTicketsApi(page, { get: [ok(ticketsBody([makeTicket({ id: 7 })]))] });
  await page.goto('/');
  await expect(bugDesk(page).rows).toHaveCount(1);
});

test('диалог открывается, заполняется и закрывается с клавиатуры, фокус виден и возвращается', async ({ page }) => {
  const ui = bugDesk(page);

  await page.keyboard.press('Tab');
  await expectVisibleFocus(ui.openButton);

  await page.keyboard.press('Enter');
  await expect(ui.dialog).toBeVisible();
  await expectVisibleFocus(ui.title);

  await page.keyboard.type('Не сохраняется фильтр');
  await page.keyboard.press('Tab');
  await expectVisibleFocus(ui.description);
  await page.keyboard.type('После перезагрузки страница сбрасывает фильтр.');
  await page.keyboard.press('Tab');
  await expectVisibleFocus(ui.priority);
  await page.keyboard.press('ArrowDown');
  await expect(ui.priority).toHaveValue('high');

  await page.keyboard.press('Tab');
  await expectVisibleFocus(ui.cancel);
  await page.keyboard.press('Enter');
  await expect(ui.dialog).toBeHidden();
  await expect(ui.openButton).toBeFocused();

  // Escape тоже закрывает диалог и возвращает фокус.
  await page.keyboard.press('Enter');
  await expect(ui.dialog).toBeVisible();
  await expect(ui.title).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(ui.dialog).toBeHidden();
  await expect(ui.openButton).toBeFocused();
});

test('после закрытия и повторного открытия форма чистая', async ({ page }) => {
  const ui = bugDesk(page);
  await ui.openButton.click();
  await ui.title.fill('Черновик, который надо забыть');
  await ui.description.fill('Этот текст не должен пережить закрытие.');
  await ui.priority.selectOption('low');
  await page.keyboard.press('Escape');
  await expect(ui.dialog).toBeHidden();

  await ui.openButton.click();
  await expect(ui.title).toHaveValue('');
  await expect(ui.description).toHaveValue('');
  await expect(ui.priority).toHaveValue('medium');
});

test('подписи стоят над полями', async ({ page }) => {
  const ui = bugDesk(page);
  await ui.openButton.click();
  for (const [name, field] of [
    ['Название', ui.title],
    ['Описание', ui.description],
    ['Приоритет', ui.priority],
  ] as const) {
    const label = ui.dialog.locator('label').filter({ hasText: name });
    const labelBox = await label.boundingBox();
    const fieldBox = await field.boundingBox();
    expect(labelBox && fieldBox && labelBox.y + labelBox.height <= fieldBox.y).toBeTruthy();
  }
});
