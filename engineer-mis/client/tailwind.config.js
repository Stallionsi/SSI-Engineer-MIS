/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      colors: {
        slate: { 950: '#020617' },
        // ── Theme-aware tokens (switch automatically via CSS variables) ──
        'th-surface':  'var(--th-surface)',
        'th-nav':      'var(--th-nav)',
        'th-card':     'var(--th-card)',
        'th-card-alt': 'var(--th-card-alt)',
        'th-border':   'var(--th-border)',
        'th-fg':       'var(--th-fg)',
        'th-fg2':      'var(--th-fg2)',
        'th-muted':    'var(--th-muted)',
        'th-subtle':   'var(--th-subtle)',
        'th-hover':    'var(--th-hover)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
};
