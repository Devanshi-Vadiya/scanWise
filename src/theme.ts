export const theme = {
  colors: {
    // Brand Accent
    primary: '#10B981', // clean emerald green
    primaryDark: '#059669',
    primaryLight: '#D1FAE5',

    // Verdict badges
    safe: '#10B981',
    safeBg: '#ECFDF5',
    caution: '#F59E0B',
    cautionBg: '#FEF3C7',
    blocked: '#EF4444',
    blockedBg: '#FEE2E2',

    // Light Theme
    light: {
      background: '#F9FAFB',
      card: '#FFFFFF',
      surface: '#F3F4F6',
      border: '#E5E7EB',
      text: '#111827',
      textSecondary: '#6B7280',
      textMuted: '#9CA3AF',
      placeholder: '#9CA3AF',
      dimmed: 'rgba(255, 255, 255, 0.75)',
    },

    // Dark Theme
    dark: {
      background: '#0F172A',
      card: '#1E293B',
      surface: '#334155',
      border: '#334155',
      text: '#F8FAFC',
      textSecondary: '#94A3B8',
      textMuted: '#64748B',
      placeholder: '#64748B',
      dimmed: 'rgba(30, 41, 59, 0.75)',
    },
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 40,
  },
  radii: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    full: 9999,
  },
  fontSize: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    title: 30,
  },
} as const;

export type ThemeColors = typeof theme.colors.light;
