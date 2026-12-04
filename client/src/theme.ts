import { createTheme } from '@mui/material/styles';
import type { Priority } from './api';

// Семантические токены Bug Desk; синхронизированы с HTML-прототипом.
const tokens = {
  canvas: '#ffffff',
  paper: '#ffffff',
  surfaceMuted: '#F2F1F0',
  inputHover: '#70706d',
  primaryPressed: '#0085CE',
  disabledBg: '#E3E3E3',
  disabledInk: '#696d7b',
  ink: '#000000',
  muted: '#5C5C59',
  line: '#E3E3E3',
  lineSoft: '#E3E3E3',
  inputBorder: '#adadaa',
  primary: '#00AAFF',
  primaryDark: '#0099F7',
  primaryTint: '#CFEDFF',
  focus: '#0072B3',
  error: '#FF4053',
  errorTint: '#FFE8EC',
  success: '#04E061',
  successText: '#006B39',
  successTint: '#E6F9EE',
  headerBg: '#262624',
  headerInk: '#FFFFFF',
  markBg: '#CFEDFF',
  markInk: '#0072B3',
  backdrop: '#16161666',
};

type PriorityColors = Record<Priority, { bg: string; fg: string; label: string }>;

const priorities: PriorityColors = {
  high: { bg: '#FFE8EC', fg: '#A61B34', label: 'Высокий' },
  medium: { bg: '#E9DDFD', fg: '#5626A4', label: 'Средний' },
  low: { bg: '#E6F9EE', fg: '#006B39', label: 'Низкий' },
};

declare module '@mui/material/styles' {
  interface Palette {
    bugDesk: typeof tokens;
    priority: PriorityColors;
  }
  interface PaletteOptions {
    bugDesk?: typeof tokens;
    priority?: PriorityColors;
  }
}

const mobile = '@media (max-width: 559.95px)';

const focusRing = {
  outline: `3px solid ${tokens.focus}`,
  outlineOffset: 3,
};

export const theme = createTheme({
  // 560 px — точка перелома из прототипа.
  breakpoints: { values: { xs: 0, sm: 560, md: 900, lg: 1200, xl: 1536 } },
  spacing: 8,
  shape: { borderRadius: 8 },
  palette: {
    mode: 'light',
    primary: { main: tokens.primary, dark: tokens.primaryDark, light: tokens.primaryTint, contrastText: '#000000' },
    error: { main: tokens.error, light: tokens.errorTint },
    success: { main: tokens.success, light: tokens.successTint },
    text: { primary: tokens.ink, secondary: tokens.muted },
    background: { default: tokens.canvas, paper: tokens.paper },
    divider: tokens.line,
    bugDesk: tokens,
    priority: priorities,
  },
  typography: {
    fontFamily: 'system-ui, sans-serif',
    fontSize: 15,
    body1: { fontSize: 15, lineHeight: 1.5 },
    body2: { fontSize: 14, lineHeight: 1.5 },
    h1: { fontSize: 32, fontWeight: 700, lineHeight: 1.25, letterSpacing: '-0.035em', '@media (max-width: 559.95px)': { fontSize: 26 } },
    h2: { fontSize: 22, fontWeight: 700, lineHeight: 1.3, letterSpacing: '-0.025em' },
    h3: { fontSize: 18, fontWeight: 650, lineHeight: 1.3, letterSpacing: '-0.02em' },
    button: { fontSize: 15, fontWeight: 600, lineHeight: 1.5, textTransform: 'none' },
    caption: { fontSize: 13, lineHeight: 1.5 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: tokens.canvas },
        ':focus-visible': focusRing,
        // У полей видимый фокус даёт рамка OutlinedInput (см. ниже), обводка самого input не нужна.
        '.MuiInputBase-input:focus-visible': { outline: 'none' },
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': { animationDuration: '0.01ms !important', transitionDuration: '0.01ms !important' },
        },
      },
    },
    MuiButtonBase: {
      defaultProps: { disableRipple: true },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          minHeight: 44,
          padding: '9px 16px',
          borderRadius: 8,
          '&.Mui-focusVisible': focusRing,
          '&.Mui-disabled': { backgroundColor: tokens.disabledBg, color: tokens.disabledInk },
          variants: [
            {
              props: { variant: 'contained', color: 'primary' },
              style: {
                '&:hover': { backgroundColor: tokens.primaryDark },
                '&:active': { backgroundColor: tokens.primaryPressed },
              },
            },
          ],
        },
        outlined: {
          color: tokens.ink,
          borderColor: tokens.line,
          backgroundColor: tokens.paper,
          '&:hover': { backgroundColor: tokens.surfaceMuted, borderColor: tokens.inputBorder },
          '&:active': { backgroundColor: tokens.line },
        },
      },
    },
    MuiPaper: {
      styleOverrides: { outlined: { borderColor: tokens.line, borderRadius: 10, overflow: 'hidden' } },
    },
    MuiListItem: {
      styleOverrides: {
        root: {
          '&.BugDeskTicket': {
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) auto',
            alignItems: 'start',
            gap: '6px 24px',
            padding: '16px 0',
            borderTop: `1px solid ${tokens.lineSoft}`,
            '& .BugDeskTicket-content': { gridArea: '1 / 1', minWidth: 0, overflowWrap: 'anywhere' },
            '& .BugDeskTicket-id': {
              gridArea: '2 / 1', alignSelf: 'center', overflowWrap: 'anywhere',
              color: tokens.muted, font: '13px/1.5 ui-monospace, monospace',
            },
            '& .MuiChip-root': { gridArea: '1 / 2', justifySelf: 'end' },
            [mobile]: {
              gridTemplateColumns: 'auto minmax(0, 1fr)',
              gap: '8px 12px',
              '& .BugDeskTicket-content': { gridArea: '1 / 1 / 2 / -1' },
              '& .MuiChip-root': { gridArea: '2 / 2', justifySelf: 'start' },
            },
          },
        },
      },
    },
    MuiFormLabel: {
      styleOverrides: {
        root: { fontSize: 14, fontWeight: 600, color: tokens.ink, '&.Mui-focused': { color: tokens.ink }, '&.Mui-error': { color: tokens.ink } },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: tokens.paper,
          borderRadius: 8,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: tokens.inputBorder },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: tokens.inputHover },
          '&.Mui-disabled': { backgroundColor: tokens.surfaceMuted },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: tokens.focus, borderWidth: 3 },
          '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: tokens.error },
          '&.Mui-error.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: tokens.error, borderWidth: 3 },
        },
        input: { padding: '10px 12px', minHeight: 24 },
        multiline: { padding: 0, '& textarea': { padding: '10px 12px' } },
      },
    },
    MuiFormHelperText: {
      styleOverrides: { root: { marginLeft: 0, fontSize: 13, '&.Mui-error': { color: priorities.high.fg } } },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: '6px 12px',
          overflowWrap: 'anywhere',
          '& .MuiAlert-message': { minWidth: 0 },
          variants: [
            {
              props: { variant: 'standard', severity: 'success' },
              style: { borderLeft: `4px solid ${tokens.success}`, backgroundColor: tokens.successTint, color: tokens.successText, '& .MuiAlert-icon': { color: tokens.success } },
            },
            {
              props: { variant: 'standard', severity: 'error' },
              style: { backgroundColor: tokens.errorTint, color: priorities.high.fg, '& .MuiAlert-icon': { color: tokens.error } },
            },
          ],
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          margin: 16,
          width: 'calc(100% - 32px)',
          maxWidth: 520,
          maxHeight: 'calc(100% - 32px)',
          borderRadius: 12,
          border: `1px solid ${tokens.line}`,
          boxShadow: '0 20px 60px #20233126',
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: { root: { padding: '24px 24px 20px', fontSize: 22, fontWeight: 700, lineHeight: 1.3, letterSpacing: '-0.025em', [mobile]: { padding: '20px 16px' } } },
    },
    MuiDialogContent: {
      styleOverrides: { root: { padding: '0 24px 16px', [mobile]: { padding: '0 16px 16px' } } },
    },
    MuiDialogActions: {
      defaultProps: { disableSpacing: true },
      styleOverrides: { root: { padding: '16px 24px', gap: 8, borderTop: `1px solid ${tokens.lineSoft}`, flexWrap: 'wrap', [mobile]: { padding: 16, '& .MuiButton-root': { flex: 1 } } } },
    },
    MuiBackdrop: {
      styleOverrides: { root: { '&:not(.MuiBackdrop-invisible)': { backgroundColor: tokens.backdrop } } },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 6, height: 26, fontSize: 13, fontWeight: 600,
          variants: [
            { props: { color: 'error' }, style: { backgroundColor: priorities.high.bg, color: priorities.high.fg } },
            { props: { color: 'warning' }, style: { backgroundColor: priorities.medium.bg, color: priorities.medium.fg } },
            { props: { color: 'default' }, style: { backgroundColor: priorities.low.bg, color: priorities.low.fg } },
          ],
        },
        label: { padding: '3px 9px' },
      },
    },
  },
});
