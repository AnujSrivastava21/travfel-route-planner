/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  // The app marks dark mode with data-theme="dark" on its root, so dark: classes follow that attribute.
  darkMode: ['class', '[data-theme="dark"]'],
  // Keep the existing styles exactly as they are: Tailwind's reset is off.
  corePlugins: { preflight: false },
  theme: {
    extend: {
      // The colours come from src/styles/themes, so they follow light and dark.
      colors: { ink: 'var(--ink)', soft: 'var(--soft)', paper: 'var(--paper)', mist: 'var(--mist)', gold: 'var(--gold)', navy: 'var(--navy)' },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
