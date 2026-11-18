import type { Page, Route } from '@playwright/test';

// Фикстуры повторяют формат реального API (server/README.md):
// GET 200 { tickets }, POST 201 { ticket }, 422 { message, fields }, прочие ошибки { message }.

export type Priority = 'low' | 'medium' | 'high';

export interface TicketFixture {
  id: number;
  title: string;
  description: string;
  priority: Priority;
  createdAt: string;
}

export function makeTicket(overrides: Partial<TicketFixture> & Pick<TicketFixture, 'id'>): TicketFixture {
  return {
    title: `Баг-репорт номер ${overrides.id}`,
    description: 'Описание для тестовой фикстуры очереди.',
    priority: 'medium',
    createdAt: '2026-11-18T10:00:00.000Z',
    ...overrides,
  };
}

export const ticketsBody = (tickets: TicketFixture[]) => ({ tickets });
export const ticketBody = (ticket: TicketFixture) => ({ ticket });
export const validationErrorBody = (fields: Partial<Record<'title' | 'description' | 'priority', string>>) => ({
  message: 'Проверьте поля формы.',
  fields,
});
export const errorBody = (message = 'Не удалось обработать запрос. Попробуйте ещё раз.') => ({ message });

export type Reply =
  | { status: number; json: unknown; gate?: Promise<void> }
  | { abort: true; gate?: Promise<void> };

export const ok = (json: unknown, gate?: Promise<void>): Reply => ({ status: 200, json, gate });
export const created = (ticket: TicketFixture, gate?: Promise<void>): Reply => ({ status: 201, json: ticketBody(ticket), gate });
export const fail = (status: number, json: unknown, gate?: Promise<void>): Reply => ({ status, json, gate });
export const networkError = (): Reply => ({ abort: true });

/** Управляемая задержка ответа: запрос висит, пока тест не вызовет release(). */
export function gate() {
  let release!: () => void;
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release };
}

export interface ApiCalls {
  get: number;
  posts: unknown[];
  /**
   * Заменяет ответы GET с этого момента. Нужен для сценария «ошибка → повтор»: в dev-режиме
   * React StrictMode делает два GET при старте (первый отменяется), поэтому полагаться
   * на порядковый номер GET нельзя — тест явно «чинит» API перед повтором.
   */
  setGetReplies: (replies: Reply[]) => void;
}

/**
 * Подменяет /api/tickets. Ответы выдаются по очереди; последний повторяется.
 * Возвращает журнал вызовов: число GET и тела всех POST.
 */
export async function mockTicketsApi(
  page: Page,
  { get = [ok(ticketsBody([]))], post = [] }: { get?: Reply[]; post?: Reply[] },
): Promise<ApiCalls> {
  let getReplies = get;
  let getOffset = 0;
  const calls: ApiCalls = {
    get: 0,
    posts: [],
    setGetReplies: (replies) => {
      getReplies = replies;
      getOffset = calls.get;
    },
  };

  const respond = async (route: Route, replies: Reply[], index: number) => {
    const reply = replies[Math.min(index, replies.length - 1)];
    if (!reply) {
      await route.fulfill({ status: 500, json: errorBody('Ответ не задан в тесте.') });
      return;
    }
    await reply.gate;
    if ('abort' in reply) await route.abort('connectionrefused');
    else await route.fulfill({ status: reply.status, json: reply.json });
  };

  await page.route('**/api/tickets', async (route) => {
    const request = route.request();
    if (request.method() === 'GET') {
      await respond(route, getReplies, calls.get++ - getOffset);
    } else if (request.method() === 'POST') {
      calls.posts.push(request.postDataJSON());
      await respond(route, post, calls.posts.length - 1);
    } else {
      await route.fulfill({ status: 405, json: errorBody('Метод не поддерживается.') });
    }
  });

  return calls;
}
