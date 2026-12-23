/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#effcf5",
          100: "#d9f7e6",
          600: "#13834d",
          700: "#10673e",
          900: "#123d2b",
        },
      },
    },
  },
  plugins: [],
};
