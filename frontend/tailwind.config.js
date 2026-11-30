/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1d2b2a",
        muted: "#77827f",
        paper: "#f7f8f6",
        line: "#e5e9e5",
        forest: "#1b6156",
        mint: "#e6f3ed",
        amber: "#f5a84c",
      },
      boxShadow: {
        soft: "0 16px 48px rgba(32, 54, 46, 0.08)",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
