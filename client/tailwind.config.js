/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        charcoal: '#0F0F11',
        surface: '#18181B',
        borderline: '#27272A',
        gold: {
          DEFAULT: '#D4AF37',
          light: '#E5C65C',
          dark: '#B59226',
        },
      },
      fontFamily: {
        pixel: ['var(--kd-heading-font)', 'monospace'],
        mono: ['var(--kd-body-font)', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        sheetUp: {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
      },
      animation: {
        'sheet-up': 'sheetUp 180ms cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
