import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const MAX_BODY_BYTES = 8 * 1024;
const TICKETS_PATH = '/api/tickets';
const PRIORITIES = new Set(['low', 'medium', 'high']);

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function openDatabase(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      priority TEXT NOT NULL CHECK (priority IN ('low', 'medium', 'high')),
      created_at TEXT NOT NULL
    ) STRICT
  `);
  return db;
}

async function readJson(request) {
  const mediaType = request.headers['content-type']?.split(';')[0].trim().toLowerCase();
  if (mediaType !== 'application/json') {
    throw new RequestError(415, 'Отправьте данные в формате JSON.');
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      throw new RequestError(413, 'Тело запроса слишком большое.');
    }
    chunks.push(chunk);
  }

  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks, size));
    return JSON.parse(text);
  } catch {
    throw new RequestError(400, 'Некорректный JSON.');
  }
}

function validateTicket(input) {
  const title = typeof input?.title === 'string' ? input.title.trim() : '';
  const description = typeof input?.description === 'string' ? input.description.trim() : '';
  const priority = input?.priority;
  const fields = {};

  if (!title) fields.title = 'Введите название.';
  else if (title.length < 5 || title.length > 100) {
    fields.title = 'Название должно содержать от 5 до 100 символов.';
  }

  if (!description) fields.description = 'Введите описание.';
  else if (description.length < 10 || description.length > 500) {
    fields.description = 'Описание должно содержать от 10 до 500 символов.';
  }

  if (!PRIORITIES.has(priority)) fields.priority = 'Выберите приоритет.';

  return { ticket: { title, description, priority }, fields };
}

function sendJson(response, status, data) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(data));
}

const port = Number(process.env.PORT ?? 3001);
if (!Number.isInteger(port) || port < 0 || port > 65_535) {
  throw new Error('PORT должен быть целым числом от 0 до 65535.');
}
const dbPath = process.env.DB_PATH === ':memory:'
  ? ':memory:'
  : resolve(process.env.DB_PATH ?? fileURLToPath(new URL('./data/bug-desk.sqlite', import.meta.url)));
const db = openDatabase(dbPath);
const listTickets = db.prepare(`
  SELECT id, title, description, priority, created_at AS createdAt
  FROM tickets
  ORDER BY id DESC
`);
const insertTicket = db.prepare(`
  INSERT INTO tickets (title, description, priority, created_at)
  VALUES (?, ?, ?, ?)
  RETURNING id, title, description, priority, created_at AS createdAt
`);

const server = createServer(async (request, response) => {
  const pathname = request.url?.split('?')[0];
  if (pathname !== TICKETS_PATH) {
    request.resume();
    sendJson(response, 404, { message: 'Маршрут не найден.' });
    return;
  }

  try {
    if (request.method === 'GET') {
      request.resume();
      sendJson(response, 200, { tickets: listTickets.all() });
      return;
    }

    if (request.method !== 'POST') {
      request.resume();
      response.setHeader('Allow', 'GET, POST');
      sendJson(response, 405, { message: 'Метод не поддерживается.' });
      return;
    }

    const input = await readJson(request);
    const { ticket, fields } = validateTicket(input);
    if (Object.keys(fields).length > 0) {
      sendJson(response, 422, { message: 'Проверьте поля формы.', fields });
      return;
    }

    const created = insertTicket.get(
      ticket.title,
      ticket.description,
      ticket.priority,
      new Date().toISOString(),
    );
    sendJson(response, 201, { ticket: created });
  } catch (error) {
    if (response.destroyed) return;
    if (error instanceof RequestError) {
      request.resume();
      sendJson(response, error.status, { message: error.message });
      return;
    }
    console.error(error);
    sendJson(response, 500, { message: 'Не удалось обработать запрос. Попробуйте ещё раз.' });
  }
});

server.once('close', () => db.close());
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close());
}
server.listen(port, '127.0.0.1', () => {
  console.log(`Bug Desk API: http://127.0.0.1:${server.address().port}`);
});
