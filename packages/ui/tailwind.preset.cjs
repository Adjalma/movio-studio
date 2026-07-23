/** Shared Tailwind design tokens. Apps extend this via `presets: [require("@movio-studio/ui/tailwind-preset")]`. */
module.exports = {
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#0B0B0F",
          accent: "#6D5EF7",
        },
      },
    },
  },
};
