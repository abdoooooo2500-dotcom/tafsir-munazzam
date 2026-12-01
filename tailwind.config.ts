import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: {
          50: "#FCFBF8",
          100: "#FAF8F4",
          200: "#F3EFE6",
          300: "#E8E2D5",
          400: "#D3C8B3",
        },
        emerald: {
          900: "#064E3B",
          800: "#065F46",
          700: "#047857",
        },
        gold: {
          500: "#D97706",
          600: "#B45309",
          700: "#92400E",
        },
      },
      fontFamily: {
        amiri: ["'Amiri'", "serif"],
        cairo: ["'Cairo'", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
