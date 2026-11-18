// Клиент к Bug Desk API (контракт: server/README.md). В dev-режиме /api проксирует Vite.

export type Priority = 'low' | 'medium' | 'high';
export const PRIORITIES: readonly Priority[] = ['low', 'medium', 'high'];

export interface Ticket {
  id: number;
  title: string;
  description: string;
  priority: Priority;
  createdAt: string;
}

export interface NewTicket {
  title: string;
  description: string;
  priority: Priority;
}

export type FieldErrors = Partial<Record<keyof NewTicket, string>>;

export class ApiError extends Error {
  readonly status: number;
  readonly fields: FieldErrors;

  constructor(status: number, message: string, fields: FieldErrors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

const TICKETS_URL = '/api/tickets';
const FIELD_NAMES: readonly (keyof NewTicket)[] = ['title', 'description', 'priority'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isTicket(value: unknown): value is Ticket {
  return (
    isRecord(value) &&
    typeof value.id === 'number' &&
    typeof value.title === 'string' &&
    typeof value.description === 'string' &&
    typeof value.priority === 'string' &&
    (PRIORITIES as readonly string[]).includes(value.priority)
  );
}

function pickFieldErrors(value: unknown): FieldErrors {
  const result: FieldErrors = {};
  if (!isRecord(value)) return result;
  for (const name of FIELD_NAMES) {
    const message = value[name];
    if (typeof message === 'string' && message) result[name] = message;
  }
  return result;
}

async function readBody(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

function toApiError(response: Response, body: unknown): ApiError {
  const message =
    isRecord(body) && typeof body.message === 'string' && body.message
      ? body.message
      : `Сервер ответил ошибкой ${response.status}.`;
  const fields = response.status === 422 && isRecord(body) ? pickFieldErrors(body.fields) : {};
  return new ApiError(response.status, message, fields);
}

const UNEXPECTED = 'Сервер вернул неожиданный ответ.';

export async function fetchTickets(signal?: AbortSignal): Promise<Ticket[]> {
  const response = await fetch(TICKETS_URL, { headers: { Accept: 'application/json' }, signal });
  const body = await readBody(response);
  if (!response.ok) throw toApiError(response, body);
  if (!isRecord(body) || !Array.isArray(body.tickets) || !body.tickets.every(isTicket)) {
    throw new ApiError(response.status, UNEXPECTED);
  }
  return body.tickets;
}

export async function createTicket(input: NewTicket): Promise<Ticket> {
  const response = await fetch(TICKETS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(input),
  });
  const body = await readBody(response);
  if (response.status !== 201) {
    throw response.ok ? new ApiError(response.status, UNEXPECTED) : toApiError(response, body);
  }
  if (!isRecord(body) || !isTicket(body.ticket)) throw new ApiError(response.status, UNEXPECTED);
  return body.ticket;
}

export const formatTicketId = (id: number) => `BUG-${id}`;
