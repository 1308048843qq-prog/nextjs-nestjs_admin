import base from "@repo/config/eslint.base.mjs";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";

/**
 * Web 应用 ESLint 配置：共享基础（@repo/config）+ React 专属插件层。
 * 注册 react-hooks / react-refresh 插件，使源码中已有的相关 eslint-disable
 * 指令有效，并启用最有价值的几条规则（rules-of-hooks 为 error，其余为 warn）。
 */
export default [
  ...base,
  {
    files: ["**/*.{ts,tsx}"],
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
    },
  },
];
