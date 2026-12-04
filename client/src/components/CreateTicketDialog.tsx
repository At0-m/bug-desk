import { useEffect, useRef, useState, type FormEvent } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import FormLabel from '@mui/material/FormLabel';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import {
  ApiError,
  createTicket,
  PRIORITIES,
  type FieldErrors,
  type NewTicket,
  type Priority,
  type Ticket,
} from '../api';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (ticket: Ticket) => void;
}

type FieldName = keyof NewTicket;
const FIELD_ORDER: readonly FieldName[] = ['title', 'description', 'priority'];
const EMPTY_DRAFT: NewTicket = { title: '', description: '', priority: 'medium' };

// Те же правила, что и в server/index.mjs: сервер остаётся источником истины (422).
function validate(draft: NewTicket): FieldErrors {
  const errors: FieldErrors = {};
  const title = draft.title.trim();
  const description = draft.description.trim();
  if (!title) errors.title = 'Введите название.';
  else if (title.length < 5 || title.length > 100) errors.title = 'Название должно содержать от 5 до 100 символов.';
  if (!description) errors.description = 'Введите описание.';
  else if (description.length < 10 || description.length > 500) {
    errors.description = 'Описание должно содержать от 10 до 500 символов.';
  }
  if (!PRIORITIES.includes(draft.priority)) errors.priority = 'Выберите приоритет.';
  return errors;
}

const firstInvalid = (errors: FieldErrors) => FIELD_ORDER.find((name) => errors[name]);

function FieldLabel({ htmlFor, required, children }: { htmlFor: FieldName; required?: boolean; children: string }) {
  return (
    <FormLabel htmlFor={htmlFor} required={required} sx={{ pb: '1px' }}>
      {children}
    </FormLabel>
  );
}

export function CreateTicketDialog({ open, onClose, onCreated }: Props) {
  const theme = useTheme();
  // Пока диалог открыт, ввод сохраняется (в том числе после ошибки POST).
  // После закрытия (onExited) форма сбрасывается, и повторное открытие показывает чистую форму.
  const [draft, setDraft] = useState<NewTicket>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  // Синхронный guard: state обновится только после рендера, а второй клик/Enter может прийти раньше.
  const inFlight = useRef(false);

  const refs = {
    title: useRef<HTMLInputElement>(null),
    description: useRef<HTMLTextAreaElement>(null),
    priority: useRef<HTMLSelectElement>(null),
    submit: useRef<HTMLButtonElement>(null),
  };
  // Фокус переводится после рендера: во время запроса поля отключены и не принимают фокус.
  const [focusRequest, setFocusRequest] = useState<{ target: FieldName | 'submit'; seq: number } | null>(null);
  useEffect(() => {
    if (focusRequest) refs[focusRequest.target].current?.focus();
  }, [focusRequest]); // refs стабильны, зависимость только от запроса
  const requestFocus = (target: FieldName | 'submit') => setFocusRequest((prev) => ({ target, seq: (prev?.seq ?? 0) + 1 }));

  const resetForm = () => {
    setDraft(EMPTY_DRAFT);
    setErrors({});
    setServerError(null);
    setFailed(false);
    setFocusRequest(null);
  };

  const update = (name: FieldName, value: string) => {
    setDraft((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleClose = () => {
    if (!inFlight.current) onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;

    setServerError(null);
    const clientErrors = validate(draft);
    const invalid = firstInvalid(clientErrors);
    setErrors(clientErrors);
    if (invalid) {
      requestFocus(invalid);
      return;
    }

    inFlight.current = true;
    setPending(true);
    try {
      const ticket = await createTicket({
        title: draft.title.trim(),
        description: draft.description.trim(),
        priority: draft.priority,
      });
      onCreated(ticket);
    } catch (error) {
      setFailed(true);
      if (error instanceof ApiError && error.status === 422) {
        setErrors(error.fields);
        setServerError(error.message);
        requestFocus(firstInvalid(error.fields) ?? 'submit');
      } else {
        // Текст 4xx (400/413/415) полезен пользователю; 5xx и сетевые ошибки описываем общей фразой.
        const reason =
          error instanceof ApiError ? (error.status < 500 ? `${error.message} ` : '') : 'Нет связи с сервером. ';
        setServerError(`Не удалось создать баг-репорт. ${reason}Данные сохранены в форме. Попробуйте ещё раз.`);
        requestFocus('submit');
      }
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  };

  const fieldProps = (name: FieldName) => ({
    id: name,
    name,
    fullWidth: true,
    disabled: pending,
    error: Boolean(errors[name]),
    helperText: errors[name] ?? ' ',
  });

  return (
    <Dialog
      open={open}
      onClose={handleClose} // Escape и клик по фону игнорируются во время запроса
      slotProps={{
        transition: {
          onEntered: () => {
            const title = refs.title.current;
            if (title && !inFlight.current && !focusRequest && !title.form?.contains(document.activeElement)) {
              title.focus();
            }
          },
          onExited: resetForm,
        },
      }}
      aria-labelledby="dialog-title"
    >
      <Box component="form" noValidate onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <DialogTitle id="dialog-title">Новый баг-репорт</DialogTitle>
        <DialogContent>
          <Stack spacing={0.5}>
            {/* Подпись над полем, как в прототипе: <label for> даёт полю доступное имя. */}
            <FieldLabel htmlFor="title" required>
              Название
            </FieldLabel>
            <TextField
              {...fieldProps('title')}
              required
              value={draft.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="Например, фильтр сбрасывается после обновления"
              inputRef={refs.title}
              slotProps={{ htmlInput: { maxLength: 100 } }}
            />
            <FieldLabel htmlFor="description" required>
              Описание
            </FieldLabel>
            <TextField
              {...fieldProps('description')}
              required
              multiline
              minRows={3}
              value={draft.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="Шаги воспроизведения и фактический результат"
              inputRef={refs.description}
              slotProps={{ htmlInput: { maxLength: 500 } }}
            />
            <FieldLabel htmlFor="priority">Приоритет</FieldLabel>
            <TextField
              {...fieldProps('priority')}
              select
              value={draft.priority}
              onChange={(e) => update('priority', e.target.value as Priority)}
              inputRef={refs.priority}
              slotProps={{ select: { native: true } }}
            >
              {PRIORITIES.map((value) => (
                <option key={value} value={value}>
                  {theme.palette.priority[value].label}
                </option>
              ))}
            </TextField>
          </Stack>

          {serverError && <Alert severity="error" sx={{ mt: 1 }}>{serverError}</Alert>}
          {pending && (
            <Typography role="status" sx={{ color: 'text.secondary' }}>
              Создаём баг-репорт…
            </Typography>
          )}

        </DialogContent>
        <DialogActions>
          <Button variant="outlined" onClick={handleClose} disabled={pending}>
            Отмена
          </Button>
          <Button variant="contained" type="submit" disabled={pending} ref={refs.submit}>
            {pending ? 'Отправляем…' : failed ? 'Повторить' : 'Создать'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
