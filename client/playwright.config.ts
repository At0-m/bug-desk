import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT ?? 5174);
const baseURL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    // PW_CHANNEL=chrome позволяет запустить тесты в установленном Google Chrome вместо скачанного Chromium.
    ...devices['Desktop Chrome'],
    channel: process.env.PW_CHANNEL,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'mobile-360', use: { viewport: { width: 360, height: 780 } } },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      // Все ответы API подменяются через page.route. Прокси смотрит на закрытый порт,
      // чтобы случайно не замоканный запрос упал, а не записал данные в реальную SQLite.
      BUG_DESK_API: 'http://127.0.0.1:9',
      // Тесты всегда работают с моками, даже если в оболочке экспортирован режим n8n.
      BUG_DESK_N8N_URL: '',
      BUG_DESK_N8N_TOKEN: '',
    },
  },
});
