/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  corePlugins: { preflight: false },
  theme: { extend: { colors: {
    background: 'var(--bg)', foreground: 'var(--text)', border: 'var(--border)',
    primary: { DEFAULT: 'var(--text)', foreground: 'var(--surface)' },
    card: { DEFAULT: 'var(--surface)', foreground: 'var(--text)' },
    muted: { DEFAULT: 'var(--bg-soft)', foreground: 'var(--muted)' }
  } } },
  plugins: [],
};
