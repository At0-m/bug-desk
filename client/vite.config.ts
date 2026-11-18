import { defineConfig, type ProxyOptions } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Куда проксировать /api/tickets:
 * - по умолчанию — локальный API (server/index.mjs); адрес меняется через BUG_DESK_API;
 * - если задан BUG_DESK_N8N_URL (полный Production URL вебхука) — на вебхук n8n.
 *   Токен из BUG_DESK_N8N_TOKEN добавляется заголовком X-Bug-Desk-Token на стороне Vite
 *   и в браузер не попадает. Статусы и JSON вебхука (включая 201 и 422) отдаются клиенту как есть.
 */
const TICKETS_PATH = '/api/tickets';
const PROXIED_METHODS = new Set(['GET', 'POST']);

function localApiProxy(): Record<string, ProxyOptions> {
  const target = process.env.BUG_DESK_API || 'http://127.0.0.1:3001';
  return { '/api': { target, changeOrigin: true } };
}

function parseWebhookUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error('BUG_DESK_N8N_URL должен быть полным URL вебхука, например https://n8n.example.com/webhook/bug-desk.');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('BUG_DESK_N8N_URL должен начинаться с https:// или http://.');
  }
  return url;
}

function n8nProxy(webhookRaw: string): Record<string, ProxyOptions> {
  const token = process.env.BUG_DESK_N8N_TOKEN?.trim();
  if (!token) {
    throw new Error(
      'Задан BUG_DESK_N8N_URL, но не задан BUG_DESK_N8N_TOKEN. ' +
        'Передайте токен вебхука: BUG_DESK_N8N_URL=… BUG_DESK_N8N_TOKEN=… npm run dev',
    );
  }
  const webhook = parseWebhookUrl(webhookRaw);
  // Ни токен, ни путь вебхука в лог не выводим — только origin.
  console.info(`[bug-desk] /api/tickets → n8n webhook (${webhook.origin})`);

  return {
    // Только /api/tickets (с query или без), чтобы токен не уходил с другими путями.
    [`^${TICKETS_PATH}(\\?.*)?$`]: {
      target: webhook.origin,
      changeOrigin: true,
      headers: { 'X-Bug-Desk-Token': token },
      rewrite: () => webhook.pathname + webhook.search,
      bypass: (req, res) => {
        if (PROXIED_METHODS.has(req.method ?? '')) return undefined;
        // Прочие методы не отправляем в n8n. Vite не проксирует запрос, если bypass
        // вернул строку и ответ уже завершён (res.writableEnded).
        res?.writeHead(405, { Allow: 'GET, POST', 'Content-Type': 'application/json; charset=utf-8' });
        res?.end(JSON.stringify({ message: 'Метод не поддерживается.' }));
        return req.url;
      },
    },
  };
}

export default defineConfig(({ command }) => {
  // Прокси нужен только dev- и preview-серверу; vite build переменные n8n не читает.
  const webhookUrl = process.env.BUG_DESK_N8N_URL?.trim();
  const proxy = command === 'serve' ? (webhookUrl ? n8nProxy(webhookUrl) : localApiProxy()) : undefined;

  return {
    plugins: [react()],
    server: { host: '127.0.0.1', port: 5173, proxy },
    preview: { proxy },
  };
});
