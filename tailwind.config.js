/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'dark-blue': '#080808',
        'pink': '#F7A5A5',
        'peach': '#FFDBB6',
        'light-pink': '#FFF2EF',
        'gray-custom': '#636363',
      },
    },
  },
  plugins: [],
}