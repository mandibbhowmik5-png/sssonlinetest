/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        portal: {
          bg: "#f0f2f5",
          navy: "#1e3a8a",
          blue: "#2563eb",
          blueHover: "#1d4ed8",
          accent: "#3b82f6",
          green: "#16a34a",
          greenHover: "#15803d",
          red: "#dc2626",
          surface: "#f8fafc",
          tint: "#eff6ff"
        }
      },
      fontFamily: {
        sans: [
          '"Segoe UI"',
          '"Noto Sans"',
          '"Noto Sans Bengali"',
          '"Noto Sans Devanagari"',
          "Tahoma",
          "Geneva",
          "Verdana",
          "sans-serif"
        ]
      }
    }
  },
  plugins: []
};
