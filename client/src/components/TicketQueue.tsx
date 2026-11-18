import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Paper from '@mui/material/Paper';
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
}

const rowPadding = { px: { xs: 1.75, sm: 2.75 } };

export function TicketQueue({ state, onRetry }: Props) {
  return (
    <Paper
      component="section"
      variant="outlined"
      aria-labelledby="queue-title"
      aria-busy={state.status === 'loading'}
      sx={{ borderRadius: '14px', overflow: 'hidden' }}
    >
      <Box sx={{ ...rowPadding, py: 2.25, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
        <Typography variant="h2" id="queue-title">
          Баг-репорты
        </Typography>
        {state.status === 'ready' && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {state.tickets.length}
          </Typography>
        )}
      </Box>
      <QueueBody state={state} onRetry={onRetry} />
    </Paper>
  );
}

function QueueBody({ state, onRetry }: Props) {
  const divider = { borderTop: 1, borderColor: 'bugDesk.lineSoft' } as const;

  if (state.status === 'loading') {
    return (
      <Box role="status" sx={{ ...divider, ...rowPadding, py: 4.75, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.5, color: 'text.secondary' }}>
        <CircularProgress size={20} aria-hidden="true" />
        <Typography>Загружаем очередь…</Typography>
      </Box>
    );
  }

  if (state.status === 'error') {
    return (
      <Box sx={{ ...divider, ...rowPadding, py: 2.25 }}>
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={onRetry} sx={{ minHeight: 36 }}>
              Повторить
            </Button>
          }
        >
          Не удалось загрузить очередь. {state.message}
        </Alert>
      </Box>
    );
  }

  if (state.tickets.length === 0) {
    return (
      <Box sx={{ ...divider, ...rowPadding, py: 4.75, textAlign: 'center' }}>
        <Typography component="p" sx={{ fontWeight: 700 }}>
          Баг-репортов пока нет
        </Typography>
        <Typography sx={{ mt: 0.5, color: 'text.secondary' }}>
          Создайте первый баг-репорт, чтобы он появился в очереди.
        </Typography>
      </Box>
    );
  }

  return (
    <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {state.tickets.map((ticket) => (
        <TicketRow key={ticket.id} ticket={ticket} />
      ))}
    </Box>
  );
}

function TicketRow({ ticket }: { ticket: Ticket }) {
  return (
    <Box
      component="li"
      sx={{
        borderTop: 1,
        borderColor: 'bugDesk.lineSoft',
        ...rowPadding,
        py: 2.25,
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) auto' },
        justifyItems: { xs: 'start', sm: 'stretch' },
        alignItems: 'center',
        gap: { xs: 1, sm: 1.5 },
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography component="span" sx={{ color: 'text.secondary', font: '12px/1.5 ui-monospace, monospace' }}>
          {formatTicketId(ticket.id)}
        </Typography>
        <Typography variant="h3" sx={{ mt: '3px', overflowWrap: 'anywhere' }}>
          {ticket.title}
        </Typography>
        <Typography variant="body2" sx={{ mt: '2px', overflowWrap: 'anywhere', color: 'text.secondary' }}>
          {ticket.description}
        </Typography>
      </Box>
      <PriorityChip priority={ticket.priority} />
    </Box>
  );
}

function PriorityChip({ priority }: { priority: Ticket['priority'] }) {
  const theme = useTheme();
  const colors = theme.palette.priority[priority];
  return (
    <Chip
      label={
        <>
          <Box component="span" sx={visuallyHidden}>
            Приоритет:{' '}
          </Box>
          {colors.label}
        </>
      }
      sx={{ backgroundColor: colors.bg, color: colors.fg }}
    />
  );
}

const visuallyHidden = {
  position: 'absolute',
  // В sx число 1 означает 100%, поэтому размеры заданы строками.
  width: '1px',
  height: '1px',
  margin: '-1px',
  padding: 0,
  border: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
} as const;
