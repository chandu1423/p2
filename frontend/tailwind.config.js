/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'neon-blue': '#3b82f6',
        'electric-cyan': '#06b6d4',
        'alert-red': '#f43f5e',
        'dark-bg': '#020617',
        'glass': 'rgba(15, 23, 42, 0.6)',
      },
      fontFamily: {
        orbitron: ['Orbitron', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
