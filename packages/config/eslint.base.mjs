import js from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";

/**
 * 共享 ESLint 扁平配置（@repo/config）。
 * 两个 app 通过各自的 eslint.config.mjs 复用本配置，确保前后端 lint 规则一致。
 *
 * 说明：脚手架阶段刻意保持宽松（多数风格问题降为 warn / off），
 * 目的是让 lint 可运行、可增量收敛，而不是一次性淹没在历史告警中。
 */
export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/.next/**",
      "**/node_modules/**",
      "**/.turbo/**",
      "**/coverage/**",
      "**/*.config.*",
      "**/prisma/migrations/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-empty-object-type": "off",
      "@typescript-eslint/no-require-imports": "off",
      "@typescript-eslint/no-unused-expressions": [
        "error",
        { allowShortCircuit: true, allowTernary: true },
      ],
      "no-empty": ["warn", { allowEmptyCatch: true }],
      "prefer-const": "warn",
    },
  },
);
