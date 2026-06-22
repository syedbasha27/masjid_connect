/**
 * Theme configuration for React Native Paper
 */

import { MD3LightTheme as DefaultTheme } from 'react-native-paper';
import { Colors } from './colors';

export const Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.primary,
    secondary: Colors.secondary,
    tertiary: Colors.accent,
    background: Colors.background,
    surface: Colors.surface,
    error: Colors.error,
    success: Colors.success,
    warning: Colors.warning,
    info: Colors.info,
    onPrimary: Colors.surface,
    onSecondary: Colors.surface,
    onBackground: Colors.textPrimary,
    onSurface: Colors.textPrimary,
    outline: Colors.border,
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const BorderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
};

export const Typography = {
  displayLarge: {
    fontSize: 57,
    fontWeight: '700',
    lineHeight: 64,
  },
  displayMedium: {
    fontSize: 45,
    fontWeight: '700',
    lineHeight: 52,
  },
  displaySmall: {
    fontSize: 36,
    fontWeight: '700',
    lineHeight: 44,
  },
  headlineLarge: {
    fontSize: 32,
    fontWeight: '700',
    lineHeight: 40,
  },
  headlineMedium: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 36,
  },
  headlineSmall: {
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 32,
  },
  titleLarge: {
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 28,
  },
  titleMedium: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 24,
  },
  titleSmall: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },
  bodyLarge: {
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 24,
  },
  bodyMedium: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
  },
  bodySmall: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
  },
  labelLarge: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  labelMedium: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  labelSmall: {
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 16,
  },
};
