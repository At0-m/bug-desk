import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import { ApiError, fetchTickets, formatTicketId, type Ticket } from './api';
import { CreateTicketDialog } from './components/CreateTicketDialog';
import { TicketQueue, type QueueState } from './components/TicketQueue';

// Как .shell в прототипе: контент до 1000 px плюс поля 24 px (16 px на узких экранах).
const shell = { maxWidth: { xs: 1032, sm: 1048 }, px: { xs: 2, sm: 3 } } as const;

export function App() {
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
      <Box component="header" sx={{ bgcolor: 'bugDesk.header', color: '#fff' }}>
        <Container maxWidth={false} disableGutters sx={{ ...shell, minHeight: 68, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            aria-hidden="true"
            sx={{
              display: 'grid',
              placeItems: 'center',
              width: 34,
              height: 34,
              borderRadius: '10px',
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

      <Container component="main" maxWidth={false} disableGutters sx={{ ...shell, pt: { xs: 4, sm: 7 }, pb: 4 }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'flex-end' },
            gap: 2,
            mb: 3.5,
          }}
        >
          <div>
            <Typography variant="h1">Очередь багов</Typography>
            <Typography sx={{ mt: 1.25, color: 'text.secondary' }}>
              Регистрируйте дефекты и передавайте их команде разработки.
            </Typography>
          </div>
          <Button variant="contained" onClick={openDialog}>
            + Создать баг-репорт
          </Button>
        </Box>

        {success && (
          <Alert severity="success" role="status" sx={{ mb: 2 }}>
            {success}
          </Alert>
        )}

        <TicketQueue state={queue} onRetry={() => load()} />
      </Container>

      <CreateTicketDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onCreated={handleCreated} />
    </>
  );
}
