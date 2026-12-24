import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.tsx"],
    ignores: ["src/app/layout.tsx", "src/app/opengraph-image.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Literal[value=/#[0-9a-fA-F]{3,8}\\b|(rgb|hsl)a?\\(/]",
          message: "Use a colour from tokens.css, like var(--color-action)",
        },
      ],
    },
  },
  globalIgnores(["public/sw.js"]),
]);

export default eslintConfig;
