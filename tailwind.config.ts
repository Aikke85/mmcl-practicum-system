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
        // School colours from mcl.edu.ph (2026-11-12). The red is the site's #ED1C24,
        // darkened a step so white text on it and red text on brand-soft pass WCAG AA.
        navy: {
          DEFAULT: "#00204E",
          deep: "#001C43",
        },
        "navy-soft": "#E8EDF5",
        // Actions (buttons, links, selected states): a lighter step of the navy, analogous on the colour
        // wheel (aike 2026-12-13). White on it 6.6:1, on surface 5.9:1. Red (brand) is kept for the
        // logo, errors, rejections and Cancel/Delete/Withdraw/Log out.
        action: {
          DEFAULT: "#1F5BB0",
          hover: "#184A91",
          soft: "#E6F1FB",
        },
        brand: {
          DEFAULT: "#D0141B",
          hover: "#B3111A",
          soft: "#FDECEC",
        },
        surface: "#F1F3F7",
        track: "#EFF0F3",
        border: "#DDE2EA",
        ink: "#171B24",
        // Darkened 2026-11-16 for WCAG 2.2 AA (1.4.3): #6B7280 was 4.35:1 on surface and 4.24:1 on track.
        // Now 5.1-6.0:1 on every background these tokens sit on (white, surface, track, navy-soft, brand-soft).
        muted: "#5B6472",
        "muted-light": "#5F6673",
        success: { DEFAULT: "#146C46", soft: "#E9F6EF" },
        warn: { DEFAULT: "#8A5A12", soft: "#FBF2E1" },
        info: { DEFAULT: "#2563AC", soft: "#EAF1FB" },
      },
      fontFamily: {
        sans: ["var(--font-montserrat)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl: "0.625rem",
        "2xl": "0.875rem",
      },
    },
  },
  plugins: [],
};

export default config;
