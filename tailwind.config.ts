import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#FFF4EC",
          100: "#FFE4D1",
          200: "#FFC6A5",
          300: "#FFA06D",
          400: "#FF7A38",
          500: "#FF5A00",
          600: "#ED4A00",
          700: "#C23A00",
          800: "#8F2B00",
          900: "#5C1C00",
        },
        ink: {
          50: "#F4F6F9",
          100: "#E7EAF0",
          200: "#CBD2DD",
          300: "#A3AEBF",
          400: "#6F7C90",
          500: "#4B5768",
          600: "#333D4C",
          700: "#222A36",
          800: "#141A23",
          900: "#0A0E14",
          950: "#06090D",
        },
        mint: {
          50: "#EAFBF3",
          100: "#CFF5E2",
          200: "#9DEAC7",
          300: "#63D9A6",
          400: "#2FC184",
          500: "#16A46B",
          600: "#0C8455",
          700: "#0A6844",
          800: "#095336",
          900: "#07432D",
        },
      },
      fontFamily: {
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(10,14,20,.04), 0 8px 24px -12px rgba(10,14,20,.12)",
        lift: "0 18px 40px -18px rgba(10,14,20,.28)",
        glow: "0 12px 32px -10px rgba(255,90,0,.55)",
        inset: "inset 0 1px 0 rgba(255,255,255,.08)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
      },
      animation: {
        "fade-up": "fade-up .5s cubic-bezier(.22,1,.36,1) both",
        "fade-in": "fade-in .4s ease-out both",
        marquee: "marquee 26s linear infinite",
        shimmer: "shimmer 1.8s infinite",
        float: "float 5s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
