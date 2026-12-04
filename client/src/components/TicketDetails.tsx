import { Box, Button, Dialog, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { formatTicketId, type Ticket } from '../api';

const dates = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeStyle: 'short' });

export function TicketDetails({ ticket, onClose }: { ticket: Ticket; onClose: () => void }) {
  const tone = useTheme().palette.priority[ticket.priority];
  const date = new Date(ticket.createdAt);
  return (
    <Dialog open onClose={onClose} aria-labelledby="detail-title" maxWidth={false}
      sx={{ '& .MuiDialog-container': { justifyContent: 'flex-end' } }}
      slotProps={{ paper: { sx: {
        m: 0, width: { xs: '100%', sm: 460 }, maxWidth: '100%', height: '100%', maxHeight: '100%',
        border: 0, borderRadius: 0, p: { xs: 2, sm: 3 }, overflowWrap: 'anywhere',
      } } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 2, mb: 3, borderBottom: 1, borderColor: 'divider' }}>
        <Typography sx={{ color: 'text.secondary', fontFamily: 'monospace' }}>{formatTicketId(ticket.id)}</Typography>
        <Button variant="outlined" onClick={onClose} autoFocus>Закрыть</Button>
      </Box>
      <Typography id="detail-title" variant="h2">{ticket.title}</Typography>
      <Typography variant="caption" sx={{ mt: 2, alignSelf: 'start', px: 1, py: 0.5, borderRadius: '6px', bgcolor: tone.bg, color: tone.fg, fontWeight: 600 }}>
        Приоритет: {tone.label}
      </Typography>
      <Typography sx={{ my: 3, whiteSpace: 'pre-wrap' }}>{ticket.description}</Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        Дата создания · {Number.isNaN(date.getTime()) ? 'Не указана' : <time dateTime={ticket.createdAt}>{dates.format(date)}</time>}
      </Typography>
    </Dialog>
  );
}
