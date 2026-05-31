import base from "@repo/config/eslint.base.mjs";

const baseConfigs = Array.isArray(base) ? base : [base];

/** API 应用 ESLint 配置：复用 @repo/config 共享扁平配置，并忽略 Prisma 生成产物。 */
export default [...baseConfigs, { ignores: ["src/generated/**"] }];
