import { createTheme } from '@mui/material/styles';

// Material You colour roles, in the style of the Seal Android app
interface Scheme {
  bg: string;
  card: string;
  sheet: string;
  text: string;
  muted: string;
  outline: string;
  primary: string;
  onPrimary: string;
  accent: string; // primary container: floating buttons and highlighted rows
  onAccent: string;
  chip: string; // secondary container: selected chips
  onChip: string;
}

export type PaletteName = 'green' | 'teal' | 'blue' | 'purple';

const schemes: Record<PaletteName, { light: Scheme; dark: Scheme }> = {
  green: {
    light: {
      bg: '#fdfcf0', card: '#efefdf', sheet: '#f3f3e3', text: '#1b1c16', muted: '#46483b', outline: '#76786a',
      primary: '#486400', onPrimary: '#ffffff', accent: '#cff183', onAccent: '#141f00', chip: '#dfe8bd', onChip: '#181e05'
    },
    dark: {
      bg: '#13140d', card: '#23241b', sheet: '#1f2018', text: '#e5e3d6', muted: '#c6c8b6', outline: '#909283',
      primary: '#b3d569', onPrimary: '#233600', accent: '#364d00', onAccent: '#cff183', chip: '#434a2b', onChip: '#dfe8bd'
    }
  },
  teal: {
    light: {
      bg: '#f5fbf8', card: '#e3eeea', sheet: '#e9f3ef', text: '#171d1b', muted: '#3f4946', outline: '#6f7976',
      primary: '#006b5b', onPrimary: '#ffffff', accent: '#8df5dd', onAccent: '#00201a', chip: '#cde8e0', onChip: '#07201b'
    },
    dark: {
      bg: '#0f1513', card: '#1f2724', sheet: '#1b211f', text: '#dee4e0', muted: '#bfc9c5', outline: '#89938f',
      primary: '#70d8c2', onPrimary: '#00382f', accent: '#005144', onAccent: '#8df5dd', chip: '#334b45', onChip: '#cde8e0'
    }
  },
  blue: {
    light: {
      bg: '#fafaff', card: '#e9ecf6', sheet: '#eef0fa', text: '#1a1b20', muted: '#44474f', outline: '#74777f',
      primary: '#325ea8', onPrimary: '#ffffff', accent: '#d7e3ff', onAccent: '#001b3f', chip: '#dae2f9', onChip: '#131c2b'
    },
    dark: {
      bg: '#111318', card: '#22252c', sheet: '#1d2026', text: '#e2e2e9', muted: '#c4c6d0', outline: '#8e9099',
      primary: '#acc7ff', onPrimary: '#002f67', accent: '#13458f', onAccent: '#d7e3ff', chip: '#3e4759', onChip: '#dae2f9'
    }
  },
  purple: {
    light: {
      bg: '#fff7fd', card: '#f3e8f3', sheet: '#f8edf8', text: '#1f1a20', muted: '#4c444d', outline: '#7e747e',
      primary: '#7b4c93', onPrimary: '#ffffff', accent: '#f7d8ff', onAccent: '#310049', chip: '#f0dcf4', onChip: '#241729'
    },
    dark: {
      bg: '#161217', card: '#29232a', sheet: '#231e24', text: '#eae0e8', muted: '#cfc3cd', outline: '#988e97',
      primary: '#e7b4ff', onPrimary: '#491d61', accent: '#613479', onAccent: '#f7d8ff', chip: '#51405a', onChip: '#f0dcf4'
    }
  }
};

export const paletteNames = Object.keys(schemes) as PaletteName[];
export const getScheme = (name: PaletteName, dark: boolean) => schemes[name][dark ? 'dark' : 'light'];

export function buildTheme(scheme: Scheme, dark: boolean) {
  return createTheme({
    palette: {
      mode: dark ? 'dark' : 'light',
      primary: { main: scheme.primary, contrastText: scheme.onPrimary },
      error: { main: dark ? '#ffb4ab' : '#ba1a1a' },
      background: { default: scheme.bg, paper: scheme.sheet },
      text: { primary: scheme.text, secondary: scheme.muted }
    },
    typography: { fontFamily: 'Roboto, "Segoe UI", sans-serif', button: { textTransform: 'none' } }
  });
}
