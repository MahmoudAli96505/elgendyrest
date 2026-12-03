/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fdf6ec',
          100: '#fae8cf',
          200: '#f4ce9e',
          300: '#edad61',
          400: '#e68a35',
          500: '#de6c1b',
          600: '#c25312',
          700: '#a03d12',
          800: '#823216',
          900: '#6b2a15',
          950: '#3a1208',
        },
        coal: {
          50: '#f6f6f5',
          100: '#e7e6e3',
          200: '#cdc9c3',
          300: '#a8a29a',
          400: '#7f766c',
          500: '#645c53',
          600: '#524740',
          700: '#443a35',
          800: '#3a312e',
          900: '#2b2422',
          950: '#191412',
        },
        cream: '#fdf8f0',
      },
      fontFamily: {
        sans: ['Cairo', 'Tajawal', 'system-ui', 'sans-serif'],
        display: ['Amiri', 'Cairo', 'serif'],
      },
      animation: {
        'fade-up': 'fadeUp 0.5s ease-out both',
        'fade-in': 'fadeIn 0.3s ease-out both',
        'slide-up': 'slideUp 0.35s cubic-bezier(0.16, 1, 0.3, 1) both',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(40px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
};
