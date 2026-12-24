/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ivory: "#FFF7EA",
        tomato: "#F0462D",
        peach: "#FFC3A0",
        butter: "#FFE17A",
        cobalt: "#2438E8",
        lime: "#C6F432",
        ink: "#1C1A19",
        brand: {
          50: "#FFF7EA",
          100: "#FFE17A",
          600: "#F0462D",
          700: "#D63820",
          900: "#1C1A19",
        },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ['"Instrument Sans"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
