/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          900: '#0B1426',
          800: '#13203B',
          700: '#1D2F54',
        },
      },
    },
  },
  plugins: [],
};
