/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}', '../shared/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f4f6fb',
          100: '#e6ebf5',
          200: '#c7d3e8',
          300: '#9bafd3',
          400: '#6b85b8',
          500: '#4a649b',
          600: '#374d7c',
          700: '#2a3c62',
          800: '#1c2a47',
          900: '#0f1a30',
          950: '#080f1d',
        },
        brand: {
          50: '#f5f2ff',
          100: '#ece6ff',
          200: '#dbd0ff',
          300: '#c1aaff',
          400: '#a37cff',
          500: '#8a50f7',
          600: '#7c3aed',
          700: '#6b28d9',
          800: '#5a21b5',
          900: '#4b1d94',
        },
      },
      fontFamily: {
        sans: ['Inter var', 'Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        display: ['Inter var', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 26, 48, 0.06), 0 8px 24px -12px rgba(15, 26, 48, 0.18)',
        lift: '0 18px 40px -20px rgba(15, 26, 48, 0.35)',
        inset: 'inset 0 1px 0 rgba(255,255,255,0.06)',
      },
      borderRadius: { xl: '0.9rem', '2xl': '1.15rem', '3xl': '1.5rem' },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(12px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: {
        'fade-up': 'fade-up .5s cubic-bezier(.22,1,.36,1) both',
        shimmer: 'shimmer 1.6s infinite',
      },
    },
  },
  plugins: [],
};
