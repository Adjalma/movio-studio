// @ts-check
import { baseConfig } from "./base.mjs";

/** @type {import("eslint").Linter.Config[]} */
export const nodeConfig = [
  ...baseConfig,
  {
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "CallExpression[callee.property.name='exec']",
          message:
            "Do not use child_process.exec — use spawn() with an argument array to avoid shell injection.",
        },
      ],
    },
  },
];

export default nodeConfig;
