import { useRef } from 'react';
import type { Priority, Ticket } from '../api';
import { formatTicketId } from '../api';
import { useTheme } from '@mui/material/styles';
import './queue-tools.css';

export type Filters = { query: string; priority: Priority | 'all' };
export const initialFilters: Filters = { query: '', priority: 'all' };

export function filterTickets(tickets: Ticket[], { query, priority }: Filters) {
  const term = query.trim().toLocaleLowerCase('ru');
  return tickets.filter(ticket =>
    (priority === 'all' || ticket.priority === priority) &&
    [ticket.title, ticket.description, formatTicketId(ticket.id)].some(value => value.toLocaleLowerCase('ru').includes(term))
  );
}

export function QueueControls({ tickets, filters, onChange }: {
  tickets: Ticket[]; filters: Filters; onChange: (filters: Filters) => void;
}) {
  const search = useRef<HTMLInputElement>(null);
  const { palette } = useTheme();
  const counts = { all: tickets.length, high: 0, medium: 0, low: 0 };
  for (const ticket of tickets) counts[ticket.priority]++;
  return (
    <div className="queue-tools">
      <div className="queue-search" role="search">
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="10" cy="10" r="6.5" /><path d="m15 15 5 5" />
        </svg>
        <input ref={search} aria-label="Найти баг-репорт" placeholder="Найти баг-репорт" value={filters.query}
          onChange={e => onChange({ ...filters, query: e.target.value })} />
        {filters.query && <button type="button" aria-label="Очистить поиск" onClick={() => {
          onChange({ ...filters, query: '' }); search.current?.focus();
        }}>×</button>}
      </div>
      <div className="priority-grid" role="group" aria-label="Фильтр по приоритету">
        {(['all', 'high', 'medium', 'low'] as const).map(key => {
          const tone = key === 'all' ? { label: 'Все', bg: palette.bugDesk.surfaceMuted, fg: palette.text.primary } : palette.priority[key];
          return <button type="button" key={key} aria-pressed={filters.priority === key}
            style={{ backgroundColor: tone.bg, color: tone.fg }}
            onClick={() => onChange({ ...filters, priority: key })}>
            <span>{tone.label}</span><strong>{counts[key]}</strong>
          </button>;
        })}
      </div>
    </div>
  );
}
