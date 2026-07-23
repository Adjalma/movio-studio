import { nodeConfig } from "@movio-studio/config/eslint/node.mjs";

export default [
  ...nodeConfig,
  {
    ignores: ["dist/**"],
  },
];
