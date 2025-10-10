/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx,js,jsx}"
  ],
  theme: {
    extend: {
      colors: {
        "board-bg": "#0b111f",
        "board-grid": "rgba(255, 255, 255, 0.05)",
        "block-ghost": "rgba(255, 255, 255, 0.3)"
      },
      boxShadow: {
        neon: "0 0 20px rgba(56, 189, 248, 0.6)",
        glow: "0 0 40px rgba(139, 92, 246, 0.45)"
      },
      animation: {
        pulseGlow: "pulseGlow 2s ease-in-out infinite"
      },
      keyframes: {
        pulseGlow: {
          "0%, 100%": { opacity: 0.8 },
          "50%": { opacity: 1 }
        }
      }
    }
  },
  plugins: [require("@tailwindcss/forms")]
};
