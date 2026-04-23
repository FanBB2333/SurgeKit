/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx}",
    "./landing/index.html",
    "./landing/src/**/*.{ts,tsx,css}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "SF Pro Text",
          "Inter",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "SF Mono",
          "JetBrains Mono",
          "Menlo",
          "Consolas",
          "monospace",
        ],
      },
      colors: {
        ink: {
          50: "#f6f7f9",
          100: "#eceef2",
          200: "#d5dae2",
          300: "#afb8c6",
          400: "#8391a5",
          500: "#64728a",
          600: "#4c5871",
          700: "#3d475c",
          800: "#242b3a",
          900: "#161a24",
          950: "#0c0f16",
        },
        accent: {
          DEFAULT: "#4f7cff",
          hover: "#3b68f0",
          soft: "#eaf0ff",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(16,24,40,0.04), 0 1px 3px rgba(16,24,40,0.06)",
        pop: "0 10px 32px -12px rgba(16,24,40,0.18)",
      },
    },
  },
  plugins: [],
};
