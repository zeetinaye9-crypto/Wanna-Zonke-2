import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // ── Sacramento Glass Color Palette ──────────────────────────────────────
      colors: {
        "sac-green": {
          DEFAULT: "#043927",
          50:  "#e6f0ec",
          100: "#c2d8cf",
          200: "#9bbfb0",
          300: "#72a690",
          400: "#539279",
          500: "#357f62",
          600: "#2b7055",
          700: "#1f5e46",
          800: "#124d38",
          900: "#043927",
        },
        "sac-gold": {
          DEFAULT: "#C4B581",
          100: "#f8f4e8",
          200: "#ede4c5",
          300: "#dfd19f",
          400: "#d1be7a",
          500: "#C4B581",
          600: "#b09d61",
          700: "#8e7c48",
          800: "#6d5e32",
          900: "#4c401f",
        },
        "accent-green":   "#7BA05B",
        "bg-warm":        "#FAFAF7",
        "text-primary":   "#1A1A1A",
        "text-secondary": "#5A5A5A",
        "status-error":   "#D94A4A",
        "status-success": "#2D8B4E",
      },

      // ── Typography ──────────────────────────────────────────────────────────
      fontFamily: {
        sans:  ["Inter", "Plus Jakarta Sans", "system-ui", "sans-serif"],
        mono:  ["JetBrains Mono", "Fira Code", "Courier New", "monospace"],
      },

      // ── Glassmorphism shadows ───────────────────────────────────────────────
      boxShadow: {
        "glass-panel": "0 8px 32px rgba(4, 57, 39, 0.08)",
        "glass-card":  "0 4px 16px rgba(4, 57, 39, 0.06)",
        "glass-nav":   "0 1px 16px rgba(4, 57, 39, 0.06)",
        "green-glow":  "0 0 24px rgba(4, 57, 39, 0.25)",
      },

      // ── Backdrop blurs ──────────────────────────────────────────────────────
      backdropBlur: {
        xs: "2px",
        sm: "4px",
        md: "12px",
        lg: "20px",
        xl: "40px",
      },

      // ── Animation ───────────────────────────────────────────────────────────
      keyframes: {
        "progress-fill": {
          "0%":   { width: "0%" },
          "100%": { width: "var(--progress)" },
        },
        "fade-in": {
          "0%":   { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-green": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(4, 57, 39, 0.3)" },
          "50%":       { boxShadow: "0 0 0 8px rgba(4, 57, 39, 0)" },
        },
      },
      animation: {
        "progress-fill": "progress-fill 0.8s ease-out forwards",
        "fade-in":        "fade-in 0.3s ease-out",
        "pulse-green":    "pulse-green 2s ease-in-out infinite",
      },

      // ── Min touch target ────────────────────────────────────────────────────
      minHeight: { touch: "44px" },
      minWidth:  { touch: "44px" },

      // ── Extended opacity scale (fills gaps in Tailwind's default 0/5/10/20…) ─
      // These let bg-*/5, bg-*/6, bg-*/8, bg-*/12, bg-*/15 work in @apply too.
      opacity: {
        '0':   '0',
        '5':   '0.05',
        '6':   '0.06',
        '8':   '0.08',
        '10':  '0.1',
        '12':  '0.12',
        '15':  '0.15',
        '20':  '0.2',
        '25':  '0.25',
        '30':  '0.3',
        '40':  '0.4',
        '50':  '0.5',
        '60':  '0.6',
        '70':  '0.7',
        '75':  '0.75',
        '80':  '0.8',
        '90':  '0.9',
        '95':  '0.95',
        '100': '1',
      },
    },
  },
  plugins: [],
};

export default config;
