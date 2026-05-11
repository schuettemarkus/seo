/**
 * Design tokens — single source of truth for all visual constants.
 * Components must reference these tokens. No hard-coded colors, spacing, or font sizes.
 */

export const colors = {
  accent: {
    default: '239 84% 67%', // indigo #4F46E5 as HSL
    foreground: '0 0% 100%',
  },
  light: {
    background: '0 0% 100%',
    foreground: '0 0% 3.9%',
    card: '0 0% 100%',
    cardForeground: '0 0% 3.9%',
    muted: '0 0% 96.1%',
    mutedForeground: '0 0% 45.1%',
    border: '0 0% 89.8%',
    borderSubtle: '0 0% 89.8% / 0.6',
    input: '0 0% 89.8%',
    ring: '239 84% 67%',
    destructive: '0 84.2% 60.2%',
    destructiveForeground: '0 0% 98%',
  },
  dark: {
    background: '0 0% 3.9%',
    foreground: '0 0% 98%',
    card: '0 0% 11%',
    cardForeground: '0 0% 98%',
    muted: '0 0% 14.9%',
    mutedForeground: '0 0% 63.9%',
    border: '0 0% 25%',
    borderSubtle: '0 0% 25%',
    input: '0 0% 14.9%',
    ring: '239 84% 67%',
    destructive: '0 62.8% 30.6%',
    destructiveForeground: '0 0% 98%',
  },
  chart: {
    neutral: ['0 0% 75%', '0 0% 55%', '0 0% 35%'],
  },
} as const;

export const typography = {
  fontFamily: {
    sans: 'Inter, system-ui, sans-serif',
    mono: '"Geist Mono", monospace',
  },
  fontSize: {
    h1: { size: '2.5rem', lineHeight: '1.2', weight: '700' },
    h2: { size: '1.625rem', lineHeight: '1.3', weight: '600' },
    body: { size: '0.9375rem', lineHeight: '1.6', weight: '400' },
    mono: { size: '0.8125rem', lineHeight: '1.5', weight: '400' },
    small: { size: '0.8125rem', lineHeight: '1.4', weight: '400' },
    label: { size: '0.875rem', lineHeight: '1.4', weight: '500' },
  },
} as const;

export const spacing = {
  page: {
    paddingX: '1.5rem',
    paddingY: '1.5rem',
    maxWidth: '80rem',
  },
  card: {
    padding: '1.5rem',
    gap: '1rem',
  },
  sidebar: {
    width: '16rem',
    collapsedWidth: '4rem',
  },
} as const;

export const motion = {
  easing: {
    material: [0.2, 0, 0, 1] as const,
  },
  duration: {
    page: 0.225,
    fast: 0.15,
    normal: 0.2,
    slow: 0.3,
  },
} as const;

export const elevation = {
  hover: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
} as const;
