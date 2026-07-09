import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Organic Biophilic palette — earth green + harvest gold
        primary: {
          DEFAULT: "#15803D",
          light: "#22C55E",
          dark: "#14532D",
        },
        secondary: {
          DEFAULT: "#22C55E",
        },
        accent: {
          DEFAULT: "#CA8A04", // harvest gold CTA
          light: "#EAB308",
        },
        cream: "#F0FDF4",
        ink: "#14532D",
      },
      fontFamily: {
        heading: ["var(--font-lora)", "Georgia", "serif"],
        body: ["var(--font-raleway)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        organic: "24px",
        blob: "42% 58% 63% 37% / 41% 44% 56% 59%",
      },
      boxShadow: {
        natural: "0 10px 40px -12px rgba(21, 128, 61, 0.25)",
        glass: "0 8px 32px rgba(20, 83, 45, 0.12)",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-12px)" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(24px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        "fade-up": "fade-up 0.6s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
