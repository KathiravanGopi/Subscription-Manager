/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        accent: { 50:'#ecf6f1',100:'#d7ebe0',200:'#aed8c2',300:'#7fbfa3',400:'#4da37f',500:'#2b8a66',600:'#12805c',700:'#0e6b4a',800:'#0a573c' },
      },
      fontFamily: { display: ['Newsreader','Georgia','serif'], sans: ['Inter','-apple-system','BlinkMacSystemFont','"Segoe UI"','Roboto','"Helvetica Neue"','Arial','sans-serif'] },
      boxShadow: { card:'0 1px 2px rgba(11,61,44,.06)', pop:'0 12px 32px rgba(11,61,44,.16)', 'card-dark':'0 1px 2px rgba(0,0,0,.4)' },
    },
  },
  plugins: [],
}
