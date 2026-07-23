import { nextConfig } from "@movio-studio/config/eslint/next.mjs";

export default [
  ...nextConfig,
  {
    ignores: [".next/**"],
  },
];
