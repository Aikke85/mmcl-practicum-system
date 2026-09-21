import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: "#16233B",
        "navy-soft": "#EEF1F6",
        brand: {
          DEFAULT: "#C8102E",
          soft: "#FBE7EA",
        },
        surface: "#F3F5F7",
        border: "#E7E9EE",
        ink: "#171B24",
        muted: "#6B7280",
        "muted-light": "#9AA1AC",
        success: { DEFAULT: "#1B8A5A", soft: "#E9F6EF" },
        warn: { DEFAULT: "#B7791F", soft: "#FBF2E1" },
        info: { DEFAULT: "#2563AC", soft: "#EAF1FB" },
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.125rem",
      },
    },
  },
  plugins: [],
};

export default config;
