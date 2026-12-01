import typography from '@tailwindcss/typography';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}', './vite-plugin-articles.ts'],
  theme: {
    extend: {
      colors: {
        ink: '#0a0b0f',
        panel: '#11131a',
        line: '#23252e',
        accent: '#c7f45b',
        'accent-soft': '#e6ffa8',
        muted: '#9aa1b1',
      },
      fontFamily: {
        display: ['Space Grotesk', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        body: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [typography],
};
