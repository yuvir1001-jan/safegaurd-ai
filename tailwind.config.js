/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        ink: "#17243A",
        muted: "#718096",
        accent: "#E98565",
        lavender: "#D9DDF0",
      },
      boxShadow: {
        soft: "0 12px 36px rgba(45, 62, 91, 0.08)",
      },
    },
  },
  plugins: [],
};