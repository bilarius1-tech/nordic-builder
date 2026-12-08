/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./frontend/index.html",
    "./frontend/src/**/*.{js,ts,jsx,tsx}",
  ],
  safelist: [
    // aspect-ratio classes are sometimes built dynamically via helper functions
    // (e.g. const cls = aspectClass(data.aspect)). Without safelist Tailwind JIT
    // won't emit the CSS and blocks like filmstrip collapse to 0 height.
    'aspect-[16/9]',
    'aspect-[4/3]',
    'aspect-square',
    'aspect-[3/4]',
  ],
  theme: {
    extend: {
      colors: {
        // Скандинавская палитра
        snow: '#F5F5F5',
        'light-gray': '#E8E8E8',
        pine: '#2C5F2D',
        wood: '#B0824E',
        sky: '#5B7C99',
        night: '#1A1A1A',
        slate: '#666666',
        mist: '#999999',
      },
      fontFamily: {
        // IMPORTANT:
        // - Many blocks use Tailwind's `font-heading`/`font-body` utilities.
        // - Global Design sets `--font-heading`/`--font-base` via tokens.
        // - We keep app UI stable by falling back to Inter/Source Sans Pro when vars are not set.
        heading: ['var(--font-heading)', 'Inter', 'Manrope', '-apple-system', 'sans-serif'],
        body: ['var(--font-base)', 'Source Sans Pro', '-apple-system', 'sans-serif'],
      },
      spacing: {
        'xs': '4px',
        'sm': '8px',
        'md': '16px',
        'lg': '24px',
        'xl': '32px',
        '2xl': '48px',
        '3xl': '64px',
      },
      boxShadow: {
        'nordic': '0 2px 8px rgba(0, 0, 0, 0.08)',
        'nordic-lg': '0 4px 16px rgba(0, 0, 0, 0.12)',
      },
    },
  },
  plugins: [],
}
