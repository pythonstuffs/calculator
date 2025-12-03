/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'whatsapp-teal': '#008069',
        'whatsapp-light': '#25D366',
        'whatsapp-bg': '#efeae2',
        'whatsapp-outgoing': '#e7ffdb',
      }
    },
  },
  plugins: [],
}



