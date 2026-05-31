# AI Agent 开发规范与架构准则 (agent.md)

为了防止其他 AI 助手将项目结构搞乱、丢失关键代码，或编写出质量低下的临时兼容代码，在参与本项目（NextJS-Admin & NestJS-Admin）的所有开发工作时，必须严格遵守以下规范：

---

## 1. 核心开发准则（拒绝 Mock，真机运行）

* **包管理器规范（强制使用 pnpm）**：
  * 本项目是一个 Monorepo 架构，**必须且仅能使用 `pnpm` 作为包管理器**。
  * 严禁任何 AI Agent 或开发人员在项目中使用 `npm` 或 `yarn` 进行依赖安装、卸载、升级或脚本运行，以防破坏 pnpm workspace 软链接结构或产生 `Unsupported URL Type "workspace:"` 报错。
  * 任何时候安装依赖包必须在根目录使用：`pnpm add <dependency> --filter <workspace-name>`。
* **拒绝任何 Mock 兼容**：严禁采用“假装不启用”、“临时返回 false”或硬编码旁路的方式来妥协前端的不完整功能。例如：
  * 传输加解密配置必须 100% 真实获取数据库的安全配置。
  * 前端检测到开启时必须配合 RSA 加密，后端接收必须实时解密。
* **分层解耦架构**：
  * **前端 API**：底层 Axios 实例、防重请求、网络拦截器、Token 和租户 ID（`X-Tenant-Id`）的注入必须隔离在 [api-client.ts](file:///f:/Code/Work/nextjs_admin/apps/web/src/lib/api-client.ts) 中。具体的业务 API 必须按后端 Controller 模块物理切分在 `src/api/` 下的子文件（如 `user.ts`, `chat.ts` 等）中。**[api.ts](file:///f:/Code/Work/nextjs_admin/apps/web/src/lib/api.ts) 必须作为门面（Facade），只负责统一的 re-export**，严禁在 `api.ts` 中直接书写业务 API 逻辑。
  * **后端模块**：按 sys/、auth/、dashboard/、monitor/ 模块合理隔离，保证逻辑内聚。接口返回值应统一使用拦截器包装。

---

## 2. 国际化 (i18n) 一步到位同步规范

* **不要硬编码中文/英文**：系统内所有可见文本、表格字段名、按钮文案、提示语以及错误信息必须用 `t('...')` 进行包裹。
* **一键同步同步流**：当您新增、删除或更新了含有 `t(...)` 的代码后，**必须且仅能运行以下一键同步命令**，严禁手动去修改本地翻译 JSON：
  * **项目根目录下运行**：`pnpm --filter @repo/web i18n:sync`
  * **前端 `apps/web` 目录下运行**：`pnpm i18n:sync`
  * *注：该命令会自动按序执行扫描提取（`i18n:extract`）和自动翻译（`i18n:translate`），一步到位地保证翻译文件和代码强一致。*

---

## 3. 分布式任务队列规范 (BullMQ)

* **严禁单进程内存定时任务**：定时任务（Job 模块）和高负载/大计算量的异步消费任务（如批量发信、重推、导出），**必须且仅能使用 BullMQ 配合 Redis 队列进行分布式抢占消费**，严禁使用单机进程内定时器（如 `SchedulerRegistry` 或本地 `setInterval`），防止多实例/多容器副本部署下任务被重复触发多次的生产 Bug。
* **排程动态注入**：
  * 系统初始化时需先清洗 Redis 中的旧可重复任务（Repeatable Jobs），再根据数据库中 status 为 1 的任务重新动态注册到 Redis 侧。
  * 任务停用或删除时，同步从 Redis repeatable jobs 中下架移除。

---

## 4. 传输加解密规范

* **端到端非对称 RSA + 对称 AES**：
  * 密码传输等核心敏感接口，必须通过 RSA 2048 位密钥对与 `RSA_PKCS1_PADDING` 填充模式进行加解密。
  * 响应大报文加密需配合 AES-256-GCM，响应报文按照 Java 规范拼接 16 字节验证 Tag 后做统一 Base64 编码，格式为 `Base64(IV) + "." + Base64(Ciphertext + 16字节Tag)`。
* **前端 jsencrypt 动态导入**：
  * 前端由于在 Next.js 的 SSR 机制下运行，使用 `jsencrypt` 等依赖浏览器 `window` 对象的加解密库时，**必须在客户端动作（如 Submit）中动态 `await import("jsencrypt")` 载入**，严禁在文件顶部进行静态 `import`，防止导致 SSR 阶段抛出 `window is not defined` 编译失败。

---

## 5. 数据库隔离与逻辑安全

* **多租户数据防护**：所有含租户标识的表，在 Prisma 查询和写入时必须受到统一的租户过滤器拦截约束，不得写出越界提取其他租户数据的逻辑。
* **全局逻辑删除过滤**：所有的逻辑删除数据过滤必须由 Prisma Service 自带的 `$extends` 拦截器自动注入实现，不允许在具体的 Service 查询中手动追加大量的 `deleted: 0` 查询条件。
* **级联关系先期校验**：进行数据删除操作前，必须进行级联关系的安全校验（如删除部门、岗位时，若数据库有用户与其绑定，需主动拦截并返回业务错误提示）。

---

## 6. 运维监控轻量化

* **免编译依赖的 SSH 探针**：服务器管理使用 `SysServer` 模型存储配置，进行 SSH 连通性测试时，必须使用 Node.js 原生的 `net.connect` 建立高可用的端口 TCP 连接探针，禁止引入额外、在某些平台编译极其繁重且容易引起依赖失败的底层外部 C++ 模块。
* **细粒度缓存清理**：缓存管理接口必须支持列出 Redis 所有的 key 列表，并允许按特定 key 或通配符前缀批量清除对应缓存。
