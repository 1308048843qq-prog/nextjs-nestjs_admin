<p align="center">
  <strong>NextJS-Admin</strong>
</p>

<p align="center">
  全栈中后台管理系统 / Monorepo 架构 / 多租户 SaaS
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-%3E%3D20-339933?logo=node.js&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/TypeScript-6.x-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Next.js-16-000000?logo=next.js&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white" alt="NestJS" />
  <img src="https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/PostgreSQL-PostgreSQL-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white" alt="Redis" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/pnpm-9-F69220?logo=pnpm&logoColor=white" alt="pnpm" />
  <img src="https://img.shields.io/badge/Turborepo-2-EF4444?logo=turborepo&logoColor=white" alt="Turborepo" />
</p>

---

## 项目简介

NextJS-Admin 是一套基于 **Next.js 16 + NestJS 11** 的全栈中后台管理系统，采用 Turborepo 管理的 Monorepo 架构，内置多租户 SaaS 隔离、RBAC 权限模型、数据权限范围控制、端到端传输加解密、分布式任务调度、实时通讯等企业级能力，开箱即用。

---

## 核心特性

| 领域 | 能力 |
|------|------|
| 多租户 | 基于 Prisma `$extends` 的透明租户隔离，超级管理员跨租户管理 |
| 权限体系 | RBAC 角色-菜单-权限 + 五级数据权限范围（全部 / 自定义 / 本部门 / 本部门及以下 / 仅本人） |
| 传输安全 | RSA 2048 非对称加密 + AES-256-GCM 对称加密，密钥可持久化到数据库，支持多实例共享 |
| 任务调度 | BullMQ + Redis 分布式队列，动态 Cron 注入，防止多实例重复触发 |
| 实时通讯 | WebSocket（ws）网关：私聊 / 群聊 / 在线 SSH 终端 |
| 国际化 | i18next 双语（zh / en），一键扫描提取 + 自动翻译同步 |
| 逻辑删除 | Prisma 扩展自动拦截 `delete` / `deleteMany`，透明转为 `deleted: 1` |
| 审计追踪 | `createBy` / `updateBy` 审计字段由 Prisma 扩展自动注入 |
| 运维监控 | 服务器 SSH 管理、Redis 缓存管理、在线用户监控、API 访问日志 |
| 文件存储 | S3 兼容协议（RustFS / MinIO / 阿里云 OSS），支持多存储策略与文件分组 |

---

## 技术栈

### 前端 (`apps/web`)

| 技术 | 版本 | 用途 |
|------|------|------|
| Next.js | 16 | App Router 全栈框架 |
| React | 19 | UI 渲染 |
| Tailwind CSS | 4 | 原子化样式 |
| shadcn/ui (Base UI) | - | 组件库 |
| Zustand | 5 | 客户端全局状态 |
| TanStack Query | 5 | 服务端状态管理 |
| TanStack Table | 8 | 数据表格 |
| i18next | 26 | 国际化 |
| Axios | 1.x | HTTP 客户端 |
| Recharts | 3 | 图表 |
| XTerm.js | 5 | Web 终端 |
| jsencrypt | 3 | RSA 前端加密 |

### 后端 (`apps/api`)

| 技术 | 版本 | 用途 |
|------|------|------|
| NestJS | 11 | 后端框架 |
| Prisma | 7 | ORM（`@prisma/adapter-pg` 驱动模式） |
| PostgreSQL | - | 主数据库（多 Schema：sys / file / message / chat / monitor） |
| Redis (ioredis) | 5 | 缓存 / 会话 / 队列 |
| BullMQ | 5 | 分布式任务队列 |
| Passport + JWT | - | 认证鉴权 |
| class-validator | - | DTO 校验 |
| Swagger | - | API 文档 |
| ssh2 | 1.x | SSH 协议连接（纯 JS，无原生编译） |
| nodemailer | 8 | 邮件发送 |
| AWS S3 SDK | 3 | 对象存储 |

### 工程化

| 技术 | 用途 |
|------|------|
| Turborepo | Monorepo 构建编排 |
| pnpm workspace | 包管理与依赖链接 |
| TypeScript 6 | 类型系统 |
| ESLint 9 | 代码检查 |

---

## 项目结构

```
nextjs-admin/
├── apps/
│   ├── web/                        # 前端应用 (@repo/web)
│   │   ├── src/
│   │   │   ├── api/                # 业务 API 模块（按后端 Controller 拆分）
│   │   │   ├── app/                # Next.js App Router 页面
│   │   │   │   ├── (auth)/         #   登录 / 注册 / 忘记密码
│   │   │   │   ├── (authenticated)/#   认证后业务页面（system/org/dashboard/log/monitor 等）
│   │   │   │   └── (errors)/       #   401 / 403 / 404
│   │   │   ├── components/         # 通用组件
│   │   │   │   ├── ui/             #   基础 UI 组件 (shadcn/ui)
│   │   │   │   ├── layout/         #   布局组件
│   │   │   │   ├── data-table/     #   数据表格组件
│   │   │   │   └── shared/         #   跨模块共享组件
│   │   │   ├── features/           # 功能域页面组件
│   │   │   ├── hooks/              # 自定义 Hooks
│   │   │   ├── i18n/               # 国际化配置与翻译文件
│   │   │   ├── lib/                # 工具库（api-client / crypto / utils）
│   │   │   ├── stores/             # Zustand 状态仓库
│   │   │   └── styles/             # 全局样式与主题
│   │   └── i18next-scanner.config.cjs
│   │
│   └── api/                        # 后端应用 (@repo/api)
│       ├── prisma/
│       │   └── schema.prisma       # 数据库模型（多 Schema）
│       └── src/
│           ├── auth/               # 认证模块（JWT / 密码 / 短信 / 加解密）
│           ├── common/             # 公共层
│           │   ├── context/        #   RequestContext (AsyncLocalStorage)
│           │   ├── decorators/     #   自定义装饰器
│           │   ├── dto/            #   通用 DTO
│           │   ├── filters/        #   全局异常过滤器
│           │   ├── guards/         #   JWT / 权限守卫
│           │   ├── interceptors/   #   响应包装 / 日志 / 上下文拦截器
│           │   └── services/       #   BaseCrudService 基类
│           ├── dashboard/          # 仪表盘
│           ├── health/             # 健康检查
│           ├── prisma/             # Prisma 服务（租户隔离 / 逻辑删除 / 审计注入）
│           ├── redis/              # Redis 服务
│           ├── storage/            # S3 对象存储
│           └── sys/                # 系统业务模块
│               ├── user/           #   用户管理
│               ├── role/           #   角色管理
│               ├── menu/           #   菜单管理
│               ├── dept/           #   部门管理
│               ├── post/           #   岗位管理
│               ├── dict/           #   字典管理
│               ├── config/         #   系统配置
│               ├── tenant/         #   租户管理
│               ├── file/           #   文件管理
│               ├── notice/         #   通知公告
│               ├── chat/           #   即时通讯（WebSocket）
│               ├── email/          #   邮件服务（BullMQ 消费）
│               ├── sms/            #   短信服务（BullMQ 消费）
│               ├── push/           #   推送服务
│               ├── payment/        #   支付服务
│               ├── wechat/         #   微信服务
│               ├── log/            #   日志管理（登录日志 / 操作日志）
│               ├── job/            #   定时任务（BullMQ 分布式调度）
│               └── monitor/        #   运维监控（服务器 / 缓存 / 在线用户 / SSH 终端）
│
├── packages/
│   ├── shared/                     # 前后端共享类型与工具 (@repo/shared)
│   └── config/                     # 共享 ESLint / TypeScript 配置 (@repo/config)
│
├── turbo.json                      # Turborepo 构建配置
├── pnpm-workspace.yaml             # pnpm workspace 配置
├── package.json                    # 根 package.json
├── AGENTS.md                       # AI Agent 开发规范
└── README.md                       # 本文件
```

---

## 快速开始

### 环境要求

- Node.js >= 20
- pnpm 9.x
- PostgreSQL
- Redis

### 安装依赖

```bash
# 在项目根目录执行
pnpm install
```

### 配置环境变量

```bash
# 复制后端环境变量模板
cp apps/api/.env.example apps/api/.env

# 编辑 .env 填写真实配置
# 必须配置项：DATABASE_URL / JWT_SECRET / REDIS_HOST / REDIS_PORT
```

`.env` 关键配置项说明：

| 变量 | 说明 | 示例 |
|------|------|------|
| `DATABASE_URL` | PostgreSQL 连接字符串 | `postgresql://user:pass@localhost:5432/nextjs_admin` |
| `JWT_SECRET` | JWT 签名密钥（必须配置，否则后端拒绝启动） | - |
| `JWT_EXPIRES_IN` | Token 过期时间 | `7d` |
| `REDIS_HOST` | Redis 地址 | `127.0.0.1` |
| `REDIS_PORT` | Redis 端口 | `6379` |
| `REDIS_PASSWORD` | Redis 密码 | - |
| `S3_ENDPOINT` | S3 兼容存储端点 | `http://127.0.0.1:9000` |
| `S3_BUCKET` | 存储桶名称 | `nextjs-admin` |
| `CORS_ORIGIN` | CORS 允许源 | `http://localhost:3000` |
| `PORT` | 后端服务端口 | `4000` |

### 初始化数据库

```bash
# 生成 Prisma Client
pnpm --filter @repo/api prisma:generate

# 执行数据库迁移
pnpm --filter @repo/api prisma:migrate

# 填充种子数据
pnpm --filter @repo/api prisma:seed
```

### 启动开发服务器

```bash
# 同时启动前端和后端（推荐）
pnpm dev

# 或分别启动
pnpm --filter @repo/web dev    # 前端 http://localhost:3000
pnpm --filter @repo/api dev    # 后端 http://localhost:4000
```

启动后可访问：

- 前端：http://localhost:3000
- 后端 API：http://localhost:4000/api
- Swagger 文档：http://localhost:4000/api/docs

---

## 构建与部署

```bash
# 生产构建
pnpm build

# 代码检查
pnpm lint

# 测试
pnpm test

# 清理构建产物
pnpm clean
```

---

## 数据库架构

项目使用 PostgreSQL 多 Schema 设计，通过 Prisma 7 的 `@prisma/adapter-pg` 驱动模式连接：

| Schema | 用途 | 主要模型 |
|--------|------|----------|
| `sys` | 系统核心 | SysUser, SysRole, SysMenu, SysDept, SysPost, SysDictType, SysDictData, SysConfigGroup, SysTenant |
| `file` | 文件存储 | SysFileConfig, SysFileGroup, SysFile |
| `message` | 消息通知 | SysNotice, SysNoticeSendLog, SysUserNotice |
| `chat` | 即时通讯 | SysChatGroup, SysChatGroupMember, SysChatGroupMessage, SysChatMessage, SysUserBlacklist |
| `monitor` | 运维监控 | SysLoginLog, SysOperLog, SysJob, SysJobLog, SysApiAccessLog, SysServer, SysSmsLog |

---

## 架构设计

### 请求上下文与数据隔离

```
HTTP Request
  │
  ├─ RequestContextInterceptor ──→ RequestContext (AsyncLocalStorage)
  │                                   ├─ userId / deptId / tenantId
  │                                   ├─ dataScope / authorizedDeptIds
  │                                   └─ isSuperAdmin
  │
  ├─ JWT Auth Guard ──→ Token 验证
  ├─ Permissions Guard ──→ 接口权限校验
  │
  └─ PrismaService.$extends
       ├─ 租户隔离：自动注入 where.tenantId / data.tenantId
       ├─ 逻辑删除：自动注入 where.deleted=0，拦截 delete → update deleted=1
       ├─ 数据权限：按 dataScope 级别注入 deptId / createBy 过滤
       └─ 审计字段：自动注入 createBy / updateBy
```

### 统一响应格式

后端所有接口通过 `TransformInterceptor` 包装为统一信封：

```typescript
{ success: boolean; data: T; message: string }
```

前端通过 `unwrap<T>()` 函数自动解包，业务层直接操作裸数据。

### 前端 API 分层

```
业务组件
  │
  ├─ src/api/*.ts ──→ 按 Controller 模块拆分的业务 API 函数
  │
  ├─ src/lib/api.ts ──→ 纯 re-export 门面（禁止写业务逻辑）
  │
  └─ src/lib/api-client.ts ──→ Axios 实例
                                 ├─ 请求拦截：Token / TenantId 注入
                                 ├─ 响应拦截：401 处理 / 业务错误 toast
                                 └─ GET 请求去重
```

### 分布式任务调度

```
JobService.onModuleInit()
  │
  ├─ 1. 清空 Redis 旧 Repeatable Jobs
  ├─ 2. 从数据库加载 status=1 的任务
  └─ 3. 逐条注册到 BullMQ 队列
       │
       ├─ Cron 表达式预校验（cron.CronJob）
       └─ JobConsumer ──→ 异步消费 + 审计日志
```

---

## 国际化

项目使用 `i18next` + `react-i18next` 实现中英双语支持。

```bash
# 新增/修改 t('...') 后，一键同步翻译文件
pnpm --filter @repo/web i18n:sync

# 等价于依次执行：
pnpm --filter @repo/web i18n:extract    # 扫描提取
pnpm --filter @repo/web i18n:translate  # 自动翻译
```

翻译文件位于 `apps/web/src/i18n/locales/` 下（`zh.json` / `en.json`），严禁手动修改。

---

## 传输加解密

```
前端 (crypto.ts)                     后端 (CryptoService)
  │                                     │
  ├─ cryptoApi.config() ──────────────→ 读取安全配置
  │   获取 { enabled, publicKey }       │
  │                                     ├─ 优先从数据库读取持久化密钥
  ├─ jsencrypt RSA 加密密码             │   无配置时降级使用内存备用密钥
  │   (动态 import，避免 SSR 报错)      │
  │                                     ├─ RSA 私钥解密请求
  └─ 发送 Base64 密文 ──────────────→  │
                                        └─ AES-256-GCM 加密响应
                                            格式: Base64(IV)."."Base64(Ciphertext+Tag)
```

---

## 开发规范

详细的 AI Agent 开发规范与架构准则请参阅 [AGENTS.md](./AGENTS.md)，涵盖：

- 包管理器与 Monorepo 规范
- 国际化同步流程
- 分布式任务队列约束
- 传输加解密规范
- 数据库隔离与逻辑安全
- 运维监控轻量化
- WebSocket 规范
- 前后端架构规范
- 环境变量与安全规范

---

## License

Private - All Rights Reserved
