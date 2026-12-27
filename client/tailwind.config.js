/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Figtree Variable"', "system-ui", "sans-serif"],
      },
      // The values are in src/index.css, once for light and once for dark.
      colors: {
        page: "var(--page)",
        card: "var(--card)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        line: "var(--line)",
        control: "var(--control)",
        bar: "var(--bar)",
        accent: { DEFAULT: "var(--accent)", on: "var(--accent-on)" },
        soft: { DEFAULT: "var(--soft)", ink: "var(--soft-ink)" },
        danger: { DEFAULT: "var(--danger)", ink: "var(--danger-ink)" },
      },
    },
  },
  plugins: [],
};
