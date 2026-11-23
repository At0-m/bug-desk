import { expect, test, type Locator, type Page } from '@playwright/test';
import { resolve } from 'node:path';

/**
 * Скриншот состояния для docs/evidence. Пишется только при заданной E2E_EVIDENCE_DIR
 * (npm run test:e2e:evidence), обычный прогон ничего не сохраняет.
 */
export async function captureEvidence(page: Page, name: string) {
  const dir = process.env.E2E_EVIDENCE_DIR;
  if (!dir) return;
  const project = test.info().project.name;
  await page.screenshot({ path: resolve(dir, `${project}-${name}.png`), animations: 'disabled' });
}

/** Локаторы страницы по ролям и подписям — без привязки к CSS-классам MUI. */
export function bugDesk(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Новый баг-репорт' });
  const queue = page.getByRole('region', { name: 'Очередь багов' });
  return {
    openButton: page.getByRole('button', { name: 'Создать баг-репорт', exact: true }),
    dialog,
    title: dialog.getByLabel('Название'),
    description: dialog.getByLabel('Описание'),
    priority: dialog.getByLabel('Приоритет'),
    submit: dialog.getByRole('button', { name: /^(Создать|Повторить|Отправляем…)$/ }),
    cancel: dialog.getByRole('button', { name: 'Отмена' }),
    dialogAlert: dialog.getByRole('alert'),
    queue,
    rows: queue.getByRole('listitem'),
    successStatus: page.getByRole('status').filter({ hasText: 'создан и добавлен в очередь' }),
  };
}

/** Фокус виден: у элемента есть заметная обводка (кнопки) или утолщённая рамка поля (OutlinedInput). */
export async function expectVisibleFocus(locator: Locator) {
  await expect(locator).toBeFocused();
  const ring = await locator.evaluate((element) => {
    const own = getComputedStyle(element);
    const frame = element.closest('.MuiInputBase-root')?.querySelector('fieldset');
    const border = frame ? getComputedStyle(frame) : null;
    return {
      outline: own.outlineStyle !== 'none' ? parseFloat(own.outlineWidth) : 0,
      border: border ? parseFloat(border.borderTopWidth) : 0,
    };
  });
  expect(Math.max(ring.outline, ring.border)).toBeGreaterThanOrEqual(2);
}
