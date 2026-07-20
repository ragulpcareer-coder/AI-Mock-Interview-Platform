/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        accent: "#c8791f",
        deep: "#f3ede0",
        void: "#faf6ef",
        surface: "#ffffff",
        gold: "#e08a3c",
      },
    },
  },
  plugins: [],
}
