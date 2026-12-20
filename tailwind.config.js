/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  // The app marks dark mode with data-theme="dark" on its root, so dark: classes follow that attribute.
  darkMode: ['class', '[data-theme="dark"]'],
  // Keep the existing styles exactly as they are: Tailwind's reset is off.
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0b1f3a', 2: '#1e3a5f' },
        gold: { DEFAULT: '#c9a24a', deep: '#9a7524', soft: '#e9d6a4' },
        paper: '#faf9f6',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      backdropBlur: { glass: '18px' },
    },
  },
  plugins: [],
};
