/** Shared Tailwind design tokens. Apps extend this via `presets: [require("@movio-studio/ui/tailwind-preset")]`. */
module.exports = {
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#0B0B0F",
          accent: "#6D5EF7",
          "accent-hover": "#5B47E8",
          "accent-light": "#F2F0FF",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(15,23,42,0.04), 0 8px 24px -12px rgba(15,23,42,0.08)",
      },
    },
  },
};
