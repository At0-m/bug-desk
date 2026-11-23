import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import { ApiError, fetchTickets, formatTicketId, type Ticket } from './api';
import { CreateTicketDialog } from './components/CreateTicketDialog';
import { initialFilters } from './components/QueueControls';
import { TicketQueue, type QueueState } from './components/TicketQueue';

// Общая ширина шапки и очереди: 1000 px + поля 24 / 16 px.
const shell = { maxWidth: { xs: 1032, sm: 1048 }, px: { xs: 2, sm: 3 } } as const;

export function App() {
  const [filters, setFilters] = useState(initialFilters);
  const [queue, setQueue] = useState<QueueState>({ status: 'loading' });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback((signal?: AbortSignal) => {
    setQueue({ status: 'loading' });
    fetchTickets(signal)
      .then((tickets) => setQueue({ status: 'ready', tickets }))
      .catch((error: unknown) => {
        if (signal?.aborted) return;
        setQueue({
          status: 'error',
          message: error instanceof ApiError ? error.message : 'Нет связи с сервером.',
        });
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const openDialog = () => {
    setSuccess(null);
    setDialogOpen(true);
  };

  const handleCreated = (ticket: Ticket) => {
    setFilters(initialFilters);
    setDialogOpen(false);
    setSuccess(`Баг-репорт ${formatTicketId(ticket.id)} создан и добавлен в очередь.`);
    setQueue((prev) => {
      if (prev.status !== 'ready') return prev;
      return { status: 'ready', tickets: [ticket, ...prev.tickets.filter((t) => t.id !== ticket.id)] };
    });
    // Если очередь не была загружена, перезагружаем её с сервера.
    if (queue.status !== 'ready') load();
  };

  return (
    <>
      <Box component="header" sx={{ bgcolor: 'bugDesk.headerBg', color: 'bugDesk.headerInk' }}>
        <Container maxWidth={false} disableGutters sx={{ ...shell, height: 40, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            aria-hidden="true"
            sx={{
              display: 'grid',
              placeItems: 'center',
              width: 28,
              height: 28,
              borderRadius: '8px',
              bgcolor: 'bugDesk.markBg',
              color: 'bugDesk.markInk',
              fontWeight: 800,
            }}
          >
            B
          </Box>
          <Typography component="span" sx={{ fontSize: 17, fontWeight: 700, letterSpacing: '-0.015em' }}>
            Bug Desk
          </Typography>
        </Container>
      </Box>

      <Container component="main" maxWidth={false} disableGutters sx={{ ...shell, pt: { xs: 3, sm: 4 }, pb: 4 }}>
        <Box component="section" aria-labelledby="queue-title">
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              justifyContent: 'space-between',
              alignItems: { xs: 'stretch', sm: 'center' },
              gap: 2,
              mb: 3,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Typography variant="h1" id="queue-title">Очередь багов</Typography>
              {queue.status === 'ready' && (
                <Box component="span" aria-label={`Всего баг-репортов: ${queue.tickets.length}`} sx={{
                  bgcolor: 'bugDesk.surfaceMuted', color: 'text.secondary', borderRadius: '6px',
                  px: 1, minWidth: 28, textAlign: 'center', fontSize: 14, fontWeight: 600,
                }}>{queue.tickets.length}</Box>
              )}
            </Box>
            <Button variant="contained" onClick={openDialog} startIcon={<span aria-hidden="true">+</span>}>
              Создать баг-репорт
            </Button>
          </Box>

          {success && (
            <Alert severity="success" role="status" sx={{ mb: 2 }}>
              {success}
            </Alert>
          )}

          <TicketQueue filters={filters} onChange={setFilters} state={queue} onRetry={() => load()} />
        </Box>
      </Container>

      <CreateTicketDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onCreated={handleCreated} />
    </>
  );
}
