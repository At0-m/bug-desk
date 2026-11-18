import { createTheme } from '@mui/material/styles';
import type { Priority } from './api';

// Токены перенесены из docs/prototype/bug-desk-prototype.html.
const tokens = {
  canvas: '#f5f7fb',
  paper: '#ffffff',
  ink: '#151f35',
  muted: '#52627c',
  line: '#dbe2ee',
  lineSoft: '#e6ebf4',
  inputBorder: '#abb8ce',
  primary: '#4140b6',
  primaryDark: '#343297',
  primaryTint: '#eeedff',
  focus: '#7773e6',
  error: '#a42640',
  errorTint: '#fff0f3',
  success: '#196749',
  successTint: '#e8f7ef',
  header: '#152039',
  markBg: '#d8d5ff',
  markInk: '#35308f',
  backdrop: '#15203985',
};

type PriorityColors = Record<Priority, { bg: string; fg: string; label: string }>;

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

const focusRing = {
  outline: `3px solid ${tokens.focus}`,
  outlineOffset: 3,
};

export const theme = createTheme({
  // 560 px — точка перелома из прототипа.
  breakpoints: { values: { xs: 0, sm: 560, md: 900, lg: 1200, xl: 1536 } },
  spacing: 8,
  shape: { borderRadius: 9 },
  palette: {
    mode: 'light',
    primary: { main: tokens.primary, dark: tokens.primaryDark, light: tokens.primaryTint, contrastText: '#fff' },
    error: { main: tokens.error, light: tokens.errorTint },
    success: { main: tokens.success, light: tokens.successTint },
    text: { primary: tokens.ink, secondary: tokens.muted },
    background: { default: tokens.canvas, paper: tokens.paper },
    divider: tokens.line,
    bugDesk: tokens,
    priority: {
      high: { bg: '#ffe8ee', fg: '#9a2041', label: 'Высокий' },
      medium: { bg: '#fff0d1', fg: '#775000', label: 'Средний' },
      low: { bg: '#eef1f9', fg: '#455475', label: 'Низкий' },
    },
  },
  typography: {
    fontFamily: 'system-ui, sans-serif',
    fontSize: 15,
    body1: { fontSize: 15, lineHeight: 1.5 },
    body2: { fontSize: 14, lineHeight: 1.5 },
    h1: { fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 700, lineHeight: 1.08, letterSpacing: '-0.05em' },
    h2: { fontSize: 20, fontWeight: 700, lineHeight: 1.3, letterSpacing: '-0.025em' },
    h3: { fontSize: 16, fontWeight: 700, lineHeight: 1.4 },
    button: { fontSize: 15, fontWeight: 650, textTransform: 'none' },
    caption: { fontSize: 13 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: tokens.canvas },
        ':focus-visible': focusRing,
        // У полей видимый фокус даёт рамка OutlinedInput (см. ниже), обводка самого input не нужна.
        '.MuiInputBase-input:focus-visible': { outline: 'none' },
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
          padding: '9px 15px',
          borderRadius: 9,
          '&.Mui-focusVisible': focusRing,
          variants: [
            {
              props: { variant: 'contained', color: 'primary' },
              style: {
                '&:hover': { backgroundColor: tokens.primaryDark },
                '&.Mui-disabled': { backgroundColor: tokens.primary, color: '#fff', opacity: 0.65, cursor: 'wait' },
              },
            },
          ],
        },
        outlined: {
          color: tokens.ink,
          borderColor: tokens.line,
          backgroundColor: tokens.paper,
          '&:hover': { backgroundColor: tokens.canvas, borderColor: tokens.line },
        },
      },
    },
    MuiFormLabel: {
      styleOverrides: {
        root: { fontWeight: 650, color: tokens.ink, '&.Mui-focused': { color: tokens.ink }, '&.Mui-error': { color: tokens.ink } },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: tokens.paper,
          borderRadius: 8,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: tokens.inputBorder },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: tokens.focus, borderWidth: 3 },
          '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: tokens.error },
          '&.Mui-error.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: tokens.error, borderWidth: 3 },
        },
        input: { padding: '10px 11px', minHeight: 24 },
        multiline: { padding: 0, '& textarea': { padding: '10px 11px' } },
      },
    },
    MuiFormHelperText: {
      styleOverrides: { root: { marginLeft: 0, fontSize: 13 } },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 9,
          padding: '4px 12px',
          variants: [
            {
              props: { variant: 'standard', severity: 'success' },
              style: { backgroundColor: tokens.successTint, color: tokens.success, '& .MuiAlert-icon': { color: tokens.success } },
            },
            {
              props: { variant: 'standard', severity: 'error' },
              style: { backgroundColor: tokens.errorTint, color: tokens.error, '& .MuiAlert-icon': { color: tokens.error } },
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
          maxWidth: 510,
          maxHeight: 'calc(100% - 32px)',
          borderRadius: 14,
          border: `1px solid ${tokens.line}`,
          boxShadow: '0 20px 60px #15203938',
        },
      },
    },
    MuiBackdrop: {
      styleOverrides: { root: { '&:not(.MuiBackdrop-invisible)': { backgroundColor: tokens.backdrop } } },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 7, height: 'auto', fontSize: 13, fontWeight: 650 },
        label: { padding: '4px 9px' },
      },
    },
  },
});
