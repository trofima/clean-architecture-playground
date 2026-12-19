import {MD3LightTheme, type MD3Theme} from 'react-native-paper'

export const appTheme: MD3Theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#0e7490',
    onPrimary: '#ffffff',
    primaryContainer: '#cffafe',
    onPrimaryContainer: '#083344',
    secondary: '#334155',
    onSecondary: '#ffffff',
    secondaryContainer: '#e2e8f0',
    onSecondaryContainer: '#0f172a',
    background: '#f8fafc',
    surface: '#ffffff',
    surfaceVariant: '#f1f5f9',
    onSurface: '#0f172a',
    onSurfaceVariant: '#475569',
    outline: '#cbd5e1',
    outlineVariant: '#e2e8f0',
    error: '#dc2626',
    errorContainer: '#fee2e2',
    onErrorContainer: '#991b1b',
  },
}

export const statusColors = {
  success: {
    background: '#dcfce7',
    text: '#166534',
  },
  pending: {
    background: '#fef3c7',
    text: '#92400e',
  },
} as const

export const brandColors = {
  dark: '#0f172a',
  cyan: '#38bdf8',
} as const
