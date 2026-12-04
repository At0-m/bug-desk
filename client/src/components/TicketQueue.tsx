import { useState } from 'react';
import { QueueControls, filterTickets, initialFilters, type Filters } from './QueueControls';
import { TicketDetails } from './TicketDetails';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { formatTicketId, type Ticket } from '../api';

export type QueueState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; tickets: Ticket[] };

interface Props {
  state: QueueState;
  onRetry: () => void;
  filters: Filters;
  onChange: (filters: Filters) => void;
}

export function TicketQueue(props: Props) {
  return (
    <Box aria-busy={props.state.status === 'loading'}>
      <QueueBody {...props} />
    </Box>
  );
}

function QueueBody({ state, onRetry, filters, onChange }: Props) {
  const [selected, setSelected] = useState<Ticket | null>(null);
  if (state.status === 'loading') {
    return (
      <Box role="status" sx={{ p: 5, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.5, color: 'text.secondary' }}>
        <CircularProgress size={20} aria-hidden="true" />
        <Typography>Загружаем очередь…</Typography>
      </Box>
    );
  }

  if (state.status === 'error') {
    return (
      <Box sx={{ p: { xs: 2, sm: 3 } }}>
        <Alert severity="error">
          <Typography variant="body2" sx={{ fontWeight: 600 }}>Не удалось загрузить очередь.</Typography>
          <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{state.message}</Typography>
          <Button color="inherit" size="small" onClick={onRetry} sx={{ mt: 1 }}>Повторить</Button>
        </Alert>
      </Box>
    );
  }

  const visible = filterTickets(state.tickets, filters);
  const hasFilters = filters.query.trim() !== '' || filters.priority !== 'all';
  return (
    <>
      <QueueControls tickets={state.tickets} filters={filters} onChange={onChange} />
      {visible.length > 0 ? (
        <List aria-label="Баг-репорты" disablePadding>
          {visible.map((ticket) => (
            <TicketRow key={ticket.id} ticket={ticket} onOpen={() => setSelected(ticket)} />
          ))}
        </List>
      ) : (
        <Box sx={{ px: 2, py: 5, textAlign: 'center' }}>
          <Typography role="status" sx={{ fontWeight: 600 }}>
            {hasFilters ? 'Ничего не найдено' : 'Баг-репортов пока нет'}
          </Typography>
          {hasFilters && <Button onClick={() => onChange(initialFilters)}>Сбросить фильтры</Button>}
        </Box>
      )}
      {selected && <TicketDetails ticket={selected} onClose={() => setSelected(null)} />}
    </>
  );
}

function TicketRow({ ticket, onOpen }: { ticket: Ticket; onOpen: () => void }) {
  return (
    <ListItem className="BugDeskTicket">
      <Box className="BugDeskTicket-content">
        <Typography variant="h3" component="h2">
          <button className="ticket-open" type="button" onClick={onOpen}>{ticket.title}</button>
        </Typography>
        <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>{ticket.description}</Typography>
      </Box>
      <Typography className="BugDeskTicket-id" component="span">{formatTicketId(ticket.id)}</Typography>
      <PriorityChip priority={ticket.priority} />
    </ListItem>
  );
}

function PriorityChip({ priority }: { priority: Ticket['priority'] }) {
  const theme = useTheme();
  const color = { high: 'error', medium: 'warning', low: 'default' } as const;
  return (
    <Chip color={color[priority]} label={<>
      <Box component="span" sx={visuallyHidden}>Приоритет: </Box>
      {theme.palette.priority[priority].label}
    </>} />
  );
}

// Размеры строками: числовая единица в sx означает 100%, а не 1 px.
const visuallyHidden = {
  position: 'absolute', width: '1px', height: '1px', margin: '-1px', padding: 0,
  border: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap',
} as const;
