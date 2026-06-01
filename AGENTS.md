# AI Agent 开发规范与架构准则 (agents.md)

为了防止其他 AI 助手将项目结构搞乱、丢失关键代码，或编写出质量低下的临时兼容代码，在参与本项目（NextJS-Admin & NestJS-Admin）的所有开发工作时，必须严格遵守以下规范：

---

## 1. 核心开发准则（拒绝 Mock，真机运行）

* **包管理器规范（强制使用 pnpm）**：
  * 本项目是一个 Monorepo 架构，**必须且仅能使用 `pnpm` 作为包管理器**。
  * 严禁任何 AI Agent 或开发人员在项目中使用 `npm` 或 `yarn` 进行依赖安装、卸载、升级或脚本运行，以防破坏 pnpm workspace 软链接结构或产生 `Unsupported URL Type "workspace:"` 报错。
  * 任何时候安装依赖包必须在根目录使用：`pnpm add <dependency> --filter <workspace-name>`。
* **拒绝任何 Mock 兼容**：严禁采用"假装不启用"、"临时返回 false"或硬编码旁路的方式来妥协前端的不完整功能。例如：
  * 传输加解密配置必须 100% 真实获取数据库的安全配置。
  * 前端检测到开启时必须配合 RSA 加密，后端接收必须实时解密。
* **分层解耦架构**：
  * **前端 API**：底层 Axios 实例、防重请求、网络拦截器、Token 和租户 ID（`X-Tenant-Id`）的注入必须隔离在 [api-client.ts](file:///f:/Code/Work/nextjs_admin/apps/web/src/lib/api-client.ts) 中。具体的业务 API 必须按后端 Controller 模块物理切分在 `src/api/` 下的子文件（如 `user.ts`, `chat.ts` 等）中。**[api.ts](file:///f:/Code/Work/nextjs_admin/apps/web/src/lib/api.ts) 必须作为门面（Facade），只负责统一的 re-export**，严禁在 `api.ts` 中直接书写业务 API 逻辑。
  * **后端模块**：按 `auth/`、`sys/`（含 user、role、menu、dept、post、dict、config、email、sms、push、payment、wechat、log、job、monitor、tenant、file、notice、chat）、`dashboard/`、`health/`、`storage/` 模块合理隔离，保证逻辑内聚。接口返回值应统一使用拦截器包装。

---

## 2. 国际化 (i18n) 一步到位同步规范

* **绝对严禁在全栈代码、UI 文字、控制台日志及系统提示语中硬编码任何 Emoji 表情图标**：
  * **红线要求**：任何时候均**绝对禁止在前端提示语、表格名称、控制台日志或后端 Logger 中使用 Emoji**（例如 💡, 😄, 🚀, 🔥 等），以防止在运行 `i18n:sync` 同步提取与云翻译流时发生乱码，或由于格式解析异常引发翻译拦截器阻断报错。
  * **替代方案**：所有的视觉提示和状态图标，必须使用 `@/components/ui/` 或 `lucide-react` 中定义的标准矢量 SVG 图标组件（例如 `<Sparkles />`、`<Info />` 等）进行高级且严肃的高保真视觉呈现。
* **不要硬编码中文/英文**：系统内所有可见文本、表格字段名、按钮文案、提示语以及错误信息必须用 `t('...')` 进行包裹。
  * **Key 规范化要求（点路径英文 Key）**：**禁止在代码中使用原生中文直接作为 `t("...")` 的 Key**（防止因主英文包值为空导致自动翻译失效、引起汉化大面积丢失）。必须且仅能使用嵌套的英文点路径作为 Key（例如 `t("system.chat.settings")`），优先在英文源语言包 `en.json` 中配置基础文案，然后运行同步命令一键汉化。
* **一键同步同步流**：当您新增、删除或更新了含有 `t(...)` 的代码后，**必须且仅能运行以下一键同步命令**，严禁手动去修改本地翻译 JSON：
  * **项目根目录下运行**：`pnpm --filter @repo/web i18n:sync`
  * **前端 `apps/web` 目录下运行**：`pnpm i18n:sync`
  * *注：该命令会自动按序执行扫描提取（`i18n:extract`） and 自动翻译（`i18n:translate`），一步到位地保证翻译文件和代码强一致。*
* **i18n 配置细节**：当前支持 `zh` and `en` 两种语言，翻译文件位于 `apps/web/src/i18n/locales/` 下，使用 `i18next` + `react-i18next` + `i18next-browser-languagedetector`，语言检测优先从 `localStorage` 读取。

---

## 3. 分布式任务队列规范 (BullMQ)

* **严禁单进程内存定时任务**：定时任务（Job 模块）和高负载/大计算量的异步消费任务（如批量发信、重推、导出），**必须且仅能使用 BullMQ 配合 Redis 队列进行分布式抢占消费**，严禁使用单机进程内定时器（如 `SchedulerRegistry` 或本地 `setInterval`），防止多实例/多容器副本部署下任务被重复触发多次的生产 Bug。
* **排程动态注入**：
  * 系统初始化时需先清洗 Redis 中的旧可重复任务（Repeatable Jobs），再根据数据库中 `status` 为 `1` 的任务重新动态注册到 Redis 侧。
  * 任务停用或删除时，同步从 Redis repeatable jobs 中下架移除。
* **Cron 表达式校验**：注册 BullMQ 可重复任务前，必须使用 `cron` 库的 `CronJob` 构造器进行格式预校验，非法表达式应抛出 `BadRequestException`。

---

## 4. 传输加解密规范

* **端到端非对称 RSA + 对称 AES**：
  * 密码传输等核心敏感接口，必须通过 RSA 2048 位密钥对与 `RSA_PKCS1_PADDING` 填充模式进行加解密。
  * 响应大报文加密需配合 AES-256-GCM，响应报文按照 Java 规范拼接 16 字节验证 Tag 后做统一 Base64 编码，格式为 `Base64(IV) + "." + Base64(Ciphertext + 16字节Tag)`。
* **后端密钥管理**：
  * [CryptoService](file:///f:/Code/Work/nextjs_admin/apps/api/src/auth/crypto.service.ts) 在模块初始化时自动在内存中生成 RSA 密钥对和 AES 密钥作为备用。
  * 优先从数据库安全配置组（`SystemConfigService.getSecurity()`）读取持久化的密钥；无配置时降级使用内存备用密钥。
  * 支持通过 `regenerateAndPersist()` 方法重新生成密钥对并持久化到数据库，确保多实例共享同一密钥。
* **前端 jsencrypt 动态导入**：
  * 前端由于在 Next.js 的 SSR 机制下运行，使用 `jsencrypt` 等依赖浏览器 `window` 对象的加解密库时，**必须在客户端动作（如 Submit）中动态 `await import("jsencrypt")` 载入**，严禁在文件顶部进行静态 `import`，防止导致 SSR 阶段抛出 `window is not defined` 编译失败。
  * 统一使用 [crypto.ts](file:///f:/Code/Work/nextjs_admin/apps/web/src/lib/crypto.ts) 中的 `encryptPassword()` 方法进行密码加密。
* **前端密码加密覆盖清单（强制）**：**所有**向 API 发送密码字段的表单，在提交前**必须**调用 `encryptPassword()` 对密码进行 RSA 加密，严禁遗漏。当前已覆盖的表单及其位置：
  | 表单 | 文件 | 加密调用位置 |
  |------|------|-------------|
  | 登录 | `features/auth/components/sign-in-form.tsx` | `handleSubmit` 中 `await encryptPassword(password)` |
  | 注册 | `features/auth/components/sign-up-form.tsx` | `handleSubmit` 中 `await encryptPassword(password)` |
  | 忘记密码 | `features/auth/components/forgot-password-form.tsx` | `handleSubmit` 中 `await encryptPassword(newPassword)` |
  | 修改密码 | `app/(authenticated)/profile/components/change-password-form.tsx` | `handleSubmit` 中分别加密 `oldPassword` 和 `newPassword` |
  | 管理员创建/编辑用户 | `app/(authenticated)/system/user/page.tsx` | 表单提交前加密 `password` |
  | 管理员重置密码 | `app/(authenticated)/system/user/page.tsx` | `resetPwdMutation` 中加密默认密码 |
  * **新增表单时的强制要求**：当新增任何涉及密码传输的表单时，必须在 `handleSubmit` 中调用 `const finalPassword = await encryptPassword(password)` 并将 `finalPassword` 赋值给 API 请求体中的密码字段，**绝不允许直接传递明文密码**。

---

## 5. 数据库隔离与逻辑安全

* **多租户数据防护**：所有含租户标识（`tenantId` 字段）的表，在 Prisma 查询和写入时必须受到 [PrismaService](file:///f:/Code/Work/nextjs_admin/apps/api/src/prisma/prisma.service.ts) 的 `$extends` 拦截器自动注入 `where.tenantId` 和 `data.tenantId` 约束，不得写出越界提取其他租户数据的逻辑。
  * 超级管理员（`isSuperAdmin`）和未认证/登录流程（`userId === 0`）跳过租户隔离。
  * **无租户关联实体安全规范（级联校验防穿透）**：对于 `SysDictData`（经 `dictType` 关联隔离）和 `SysUserNotice`（经 `userId + notice` 关联隔离）等没有 `tenantId` 物理列的中间/共享实体，**绝对严禁直接无阻断查询**！必须在业务 Service 层通过级联校验或 `include` 关联 `SysDictType` 联动当前租户上下文的 `tenantId` 进行安全性前置截断拦截，严防外键级联读取漏洞（请严格参考 `DictDataService` 的多级安全阻断示例）。
  * **手写裸 SQL 安全限制（拦截失效警告）**：Prisma 拦截器对于 `$queryRaw` / `$executeRaw` 等手写 SQL 指令**完全无法拦截和自动注入参数**！严禁在常规业务中滥用手写裸 SQL；对于性能调优或复杂报表等万不得已必须使用裸 SQL 的场景，必须手工在语句里注入 `tenantId: ctx.tenantId` 并交由安全专家进行代码审查。
  * **非 Web 异步/定时上下文多租户规范（BullMQ / Schedule）**：在跑在队列（如 BullMQ）或后台定时器中的非 HTTP 请求链时，`RequestContext.get()` 将由于空上下文而**默认放行多租户限制**。因此，所有后台异步任务中如涉及数据库读写，**必须强制使用 `RequestContext.run()` 包装模拟目标租户身份**，防范特权级全表跨租户污染。
* **全局逻辑删除过滤**：所有的逻辑删除数据过滤必须由 Prisma Service 自带的 `$extends` 拦截器自动注入实现，不允许在具体的 Service 查询中手动追加大量的 `deleted: 0` 查询条件。
  * `delete` / `deleteMany` 操作会被自动拦截转换为逻辑删除（设置 `deleted: 1`），同时注入 `updateBy` 审计字段。
* **数据权限范围（DataScope）隔离**：读操作按用户角色的 `dataScope` 级别自动注入部门或创建人过滤条件：
  - `1`：全部数据（无过滤）
  - `2`：自定义数据权限（按角色授权的部门 ID 列表过滤）
  - `3`：本部门数据
  - `4`：本部门及以下数据（递归查询子部门）
  - `5`：仅本人数据（按 `createBy` 或 `id` 过滤）
* **级联关系先期校验**：进行数据删除操作前，必须进行级联关系的安全校验（如删除部门、岗位时，若数据库有用户与其绑定，需主动拦截并返回业务错误提示）。
* **审计字段自动注入**：`createBy`、`updateBy` 等审计字段由 Prisma 扩展在写操作时自动注入，业务层无需手动设置。

---

## 6. 运维监控轻量化

* **免编译依赖的 TCP 探针**：服务器连通性测试使用 `node:net` 原生 `net.connect` 建立 TCP 端口探针，禁止引入额外、在某些平台编译极其繁重且容易引起依赖失败的底层外部 C++ 模块。
* **SSH 连接使用 ssh2 库**：真实 SSH 协议连接测试和远程终端功能使用 `ssh2` 库（纯 JavaScript 实现，无原生编译依赖），通过 [SshGateway](file:///f:/Code/Work/nextjs_admin/apps/api/src/sys/monitor/ssh.gateway.ts) WebSocket 网关提供在线终端。
* **细粒度缓存清理**：缓存管理接口必须支持列出 Redis 所有的 key 列表（使用 `scanStream` 避免阻塞），并允许按特定 key 或通配符前缀批量清除对应缓存。

---

## 7. WebSocket 规范

* **认证机制**：所有 WebSocket 连接必须在连接时通过 URL 参数 `token` 传递 JWT 令牌进行身份验证，未认证连接应立即关闭并返回错误码。
* **租户隔离**：WebSocket 消息推送必须校验发送方与接收方属于同一租户，严禁跨租户推送消息。
* **当前网关**：
  * [ChatGateway](file:///f:/Code/Work/nextjs_admin/apps/api/src/sys/chat/chat.gateway.ts)（路径 `/chat`）：处理私聊、群聊消息，维护在线用户连接映射，提供静态方法 `sendToUser()` 供 HTTP 路由触发实时推送。
  * [SshGateway](file:///f:/Code/Work/nextjs_admin/apps/api/src/sys/monitor/ssh.gateway.ts)（路径 `/ssh`）：提供在线 SSH 终端，支持窗口尺寸调整（`resize` 指令）。
* **请求上下文**：WebSocket 消息处理中如需执行数据库操作，必须通过 `RequestContext.run()` 包装，确保 Prisma 扩展的租户隔离和逻辑删除过滤正常生效。

---

## 8. 后端通用架构规范

* **统一响应格式**：所有 API 响应必须通过 [TransformInterceptor](file:///f:/Code/Work/nextjs_admin/apps/api/src/common/interceptors/transform.interceptor.ts) 包装为 `{ success: boolean, data: T, message: string }` 格式。错误响应由 [AllExceptionsFilter](file:///f:/Code/Work/nextjs_admin/apps/api/src/common/filters/http-exception.filter.ts) 统一拦截并格式化。
* **前端响应解包**：前端使用 [api-client.ts](file:///f:/Code/Work/nextjs_admin/apps/web/src/lib/api-client.ts) 中的 `unwrap<T>()` 函数统一解包后端业务信封，让业务层只拿裸数据。
* **请求上下文**：[RequestContext](file:///f:/Code/Work/nextjs_admin/apps/api/src/common/context/request-context.ts) 基于 `AsyncLocalStorage` 实现，由 [RequestContextInterceptor](file:///f:/Code/Work/nextjs_admin/apps/api/src/common/interceptors/request-context.interceptor.ts) 自动注入当前用户信息（`userId`、`deptId`、`tenantId`、`dataScope`、`authorizedDeptIds`、`isSuperAdmin`），业务层通过 `RequestContext.get()` 获取。
* **CRUD 基类**：通用增删改查逻辑应继承 [BaseCrudService](file:///f:/Code/Work/nextjs_admin/apps/api/src/common/services/base-crud.service.ts)，复用 `paginate()` 和 `findOneOrThrow()` 方法，避免各模块重复实现分页与"查不到即抛错"逻辑。
* **DTO 校验**：所有入参 DTO 必须使用 `class-validator` 装饰器进行校验，全局 `ValidationPipe` 配置了 `whitelist: true`（自动剥离未装饰字段）和 `forbidNonWhitelisted: true`（拒绝多余字段）。
* **JWT 安全**：后端启动时强制要求 `JWT_SECRET` 环境变量，拒绝回退到公开默认值，否则抛出错误拒绝启动。

---

## 9. 前端架构规范

* **技术栈**：Next.js 16 (App Router) + React 19 + Tailwind CSS 4 + shadcn/ui (Base UI) + Zustand + TanStack Query/Table。
* **状态管理**：全局状态使用 Zustand（见 `src/stores/` 目录），服务端状态使用 TanStack React Query。
* **路由结构（完全物理化路由 + 动态控权）**：
  * `(auth)/`：登录、注册、忘记密码等公开页面。
  * `(authenticated)/`：需认证的业务页面，按功能模块物理组织（`system/`、`org/`、`dashboard/`、`log/`、`monitor/`、`profile/`、`settings/` 等）。
  * **禁止使用 Catch-all 动态加载与组件字典**：禁止使用类似 `[...slug]/page.tsx` 与 `component-registry.tsx` 组件映射字典的按需匹配方案，以避免出现多层 `SectionPageLayout` 布局包裹冲突及 bundle code splitting 树断层。
  * **动态控权路由守卫**：所有的安全控权统一由 `(authenticated)/layout.tsx` 对平铺后的已授权菜单路径进行匹配，当访问非授权物理路径时原地阻断并显示 403 页面，实现 100% 数据驱动控制。
  * `(errors)/`：错误页面（401、403、404）。
* **组件结构**：
  * `src/components/ui/`：基础 UI 组件（shadcn/ui 体系）
  * `src/components/layout/`：布局组件（侧边栏、头部、导航等）
  * `src/components/data-table/`：数据表格通用组件
  * `src/components/shared/`：跨模块共享业务组件
  * `src/features/`：按功能域组织的页面级具体业务组件。物理路由页面（如 `/log/loginlog/page.tsx`）应直接引入并在 Layout 中消费相应的 Feature 组件。
* **API 层**：
  * `src/lib/api-client.ts`：Axios 实例、拦截器、请求去重、Token/TenantId 注入
  * `src/lib/api.ts`：纯 re-export 门面
  * `src/api/`：按后端模块拆分的业务 API 文件
* **请求去重**：GET 请求默认自动去重（相同 URL + 参数的并发请求合并为一次），可通过 `disableDuplicate: true` 配置跳过。
* **错误处理**：响应拦截器自动处理 401（清除 Token 并重置认证状态）和业务错误（`success: false` 时 toast 提示），可通过 `skipBusinessError` / `skipErrorHandler` 配置跳过。

---

## 10. Monorepo 工程规范

* **构建工具**：使用 Turborepo 管理构建流水线，配置文件为 [turbo.json](file:///f:/Code/Work/nextjs_admin/turbo.json)。
* **Workspace 结构**：
  * `apps/web`（`@repo/web`）：Next.js 前端应用
  * `apps/api`（`@repo/api`）：NestJS 后端应用
  * `packages/shared`（`@repo/shared`）：前后端共享类型和工具
  * `packages/config`（`@repo/config`）：共享 ESLint 和 TypeScript 配置
* **Node.js 版本要求**：`>= 20`
* **TypeScript 版本**：`^6.0.3`
* **数据库**：PostgreSQL，ORM 使用 Prisma 7（`@prisma/adapter-pg` 驱动模式），Schema 文件位于 `apps/api/prisma/schema.prisma`。
* **Redis**：使用 `ioredis` 作为 Redis 客户端，配合 BullMQ 进行任务队列管理。
* **API 文档**：后端集成了 Swagger，访问地址为 `http://localhost:4000/api/docs`。

---

## 11. 环境变量与安全规范

* **必须配置的环境变量**：
  * `JWT_SECRET`：JWT 签名密钥，未配置时后端拒绝启动
  * `DATABASE_URL`：PostgreSQL 连接字符串
  * `REDIS_HOST` / `REDIS_PORT` / `REDIS_PASSWORD`：Redis 连接配置
  * `CORS_ORIGIN`：CORS 允许的源地址（默认 `http://localhost:3000`）
  * `PORT`：后端服务端口（默认 `4000`）
* **安全原则**：
  * 严禁在代码中硬编码任何密钥、密码或敏感配置
  * 严禁将 `.env` 文件提交到版本控制
  * JWT Token 存储在 `localStorage`，通过请求拦截器自动注入 `Authorization: Bearer <token>` 头
  * 租户 ID 存储在 `localStorage`，通过请求拦截器自动注入 `X-Tenant-Id` 头

---

## 12. 代码质量门禁（Lint & TypeCheck 零容忍）

* **零错误零警告**：项目要求 ESLint 和 TypeScript 编译必须保持 **0 errors, 0 warnings** 的干净状态。每次代码修改后**必须**运行以下命令验证：
  * **Lint**：`pnpm --filter @repo/web lint`
  * **TypeCheck**：`pnpm --filter @repo/web typecheck`
  * **后端编译**：`pnpm --filter @repo/api build`
* **未使用代码零容忍**：严禁在代码中遗留未使用的 import、变量、函数或参数。未使用的导入必须移除，未使用的函数参数必须以 `_` 前缀命名（如 `_props`、`_error`），未使用的解构变量同理。
* **ESLint Disable 规范**：
  * 仅在确认为有意设计（如 `react-hooks/exhaustive-deps` 故意省略依赖以避免无限循环）时才允许使用 `eslint-disable` 注释，且必须附带说明原因的注释。
  * `eslint-disable-next-line` 仅对紧随其后的**单行**生效。对于跨多行的 export 块（如 shadcn/ui 组件文件同时导出组件和变体函数/hooks），**必须使用** `/* eslint-disable <rule> */` + `/* eslint-enable <rule> */` 包裹整个 export 块，严禁使用 `eslint-disable-next-line`（它无法覆盖多行块内的后续行）。
  * 严禁遗留引用不存在规则的 `eslint-disable` 指令（会被 ESLint 报告为 unused directive）。

---

## 13. Git 提交与版本规范

* **中文提交信息规范（格式与语言要求）**：所有的 Git 提交信息（Commit Message）必须统一使用严谨、专业的中文进行语义化描述。提交格式必须严格遵守约定，前缀包含类型与受影响的物理范围（例如 `feat(web): ...` 或 `fix(api): ...`），描述主体部分必须是纯中文，严禁使用英文或中英混杂作为提交主体。
  * **正确示例**：`feat(web): 重构时间选择器为 Shadcn 风格`
  * **错误示例**：`feat(web): refactor DateTimePicker component` 或 `fix(api): 修复 SysUserNotice field 命名`
