import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#000000", panel: "#0d1217", ember: "#34d399", gold: "#6ee7b7", rouge: "#10b981",
        /* neutral grays (replace Tailwind's warm "stone"): 400 = body text, 600 = muted labels and numbers, 100-200 = near-white */
        stone: { 50: "#fafafa", 100: "#f2f2f2", 200: "#e0e0e0", 300: "#c4c4c4", 400: "#b8b8b8", 500: "#808080", 600: "#555555", 700: "#3a3a3a", 800: "#262626", 900: "#171717", 950: "#0a0a0a" },
      },
      fontFamily: { mono: ["var(--font-mono)", "ui-monospace", "monospace"], sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
      boxShadow: { glow: "0 0 0 1px rgba(52,211,153,.4)" },   /* a crisp emerald hairline, no blurry halo */
    },
  },
  plugins: [],
} satisfies Config;