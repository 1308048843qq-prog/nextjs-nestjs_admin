# NextJS-Admin Code Wiki

> 全栈后台管理系统 — Next.js 16 + NestJS 11 + Prisma 7 + BullMQ + PostgreSQL + Redis

---

## 目录

1. [项目概览](#1-项目概览)
2. [Monorepo 工程结构](#2-monorepo-工程结构)
3. [后端架构 (NestJS)](#3-后端架构-nestjs)
   - 3.1 [启动与全局配置](#31-启动与全局配置)
   - 3.2 [模块体系](#32-模块体系)
   - 3.3 [认证与授权](#33-认证与授权)
   - 3.4 [传输加解密](#34-传输加解密)
   - 3.5 [数据层 (Prisma)](#35-数据层-prisma)
   - 3.6 [通用基础设施](#36-通用基础设施)
   - 3.7 [系统管理模块 (sys/)](#37-系统管理模块-sys)
   - 3.8 [WebSocket 网关](#38-websocket-网关)
   - 3.9 [分布式任务队列 (BullMQ)](#39-分布式任务队列-bullmq)
4. [前端架构 (Next.js)](#4-前端架构-nextjs)
   - 4.1 [技术栈与构建](#41-技术栈与构建)
   - 4.2 [路由体系](#42-路由体系)
   - 4.3 [认证与路由守卫](#43-认证与路由守卫)
   - 4.4 [API 层](#44-api-层)
   - 4.5 [状态管理](#45-状态管理)
   - 4.6 [组件体系](#46-组件体系)
   - 4.7 [国际化 (i18n)](#47-国际化-i18n)
5. [共享包 (packages/)](#5-共享包-packages)
6. [数据库设计](#6-数据库设计)
7. [依赖关系图](#7-依赖关系图)
8. [环境变量与部署](#8-环境变量与部署)
9. [开发指南](#9-开发指南)

---

## 1. 项目概览

NextJS-Admin 是一个基于 Monorepo 架构的全栈后台管理系统，采用前后端分离设计：

| 维度 | 技术选型 |
|------|---------|
| 前端框架 | Next.js 16 (App Router) + React 19 |
| UI 体系 | Tailwind CSS 4 + shadcn/ui (Base UI) |
| 状态管理 | Zustand (全局) + TanStack Query (服务端) |
| 后端框架 | NestJS 11 |
| ORM | Prisma 7 (@prisma/adapter-pg 驱动模式) |
| 数据库 | PostgreSQL (多 Schema) |
| 缓存/队列 | Redis (ioredis) + BullMQ |
| 实时通信 | WebSocket (ws 库) |
| 包管理 | pnpm (workspace) |
| 构建编排 | Turborepo |

核心特性包括：多租户隔离、RBAC 权限控制、数据权限范围 (DataScope)、RSA+AES 端到端加密、分布式定时任务、在线 SSH 终端、实时聊天等。

---

## 2. Monorepo 工程结构

```
nextjs_admin/
├── apps/
│   ├── api/                  # NestJS 后端 (@repo/api)
│   │   ├── prisma/           # Prisma Schema + 迁移 + 种子
│   │   └── src/              # 后端源码
│   └── web/                  # Next.js 前端 (@repo/web)
│       ├── scripts/          # i18n 自动翻译脚本
│       └── src/              # 前端源码
├── packages/
│   ├── shared/               # 前后端共享类型与工具 (@repo/shared)
│   └── config/               # 共享 ESLint/TS 配置 (@repo/config)
├── turbo.json                # Turborepo 构建流水线配置
├── AGENTS.md                 # AI Agent 开发规范
└── README.md
```

### Workspace 依赖关系

```
@repo/api ──────► @repo/config (devDep)
                ► @repo/shared (通过 Prisma generated types)

@repo/web ──────► @repo/config (devDep)
                ► @repo/shared (dep: 共享类型契约)
```

---

## 3. 后端架构 (NestJS)

### 3.1 启动与全局配置

**入口文件**: `apps/api/src/main.ts`

启动流程：

1. **JWT 密钥强制校验** — 若 `JWT_SECRET` 环境变量未配置，直接抛出错误拒绝启动
2. **创建 NestFactory** — 注册 `WsAdapter` (WebSocket 适配器)
3. **全局前缀** — `api`，排除 `health` 端点
4. **CORS** — 允许源取自 `CORS_ORIGIN` (默认 `http://localhost:3000`)
5. **全局异常过滤器** — `AllExceptionsFilter` 统一错误响应格式
6. **全局验证管道** — `ValidationPipe` (whitelist + transform + forbidNonWhitelisted)
7. **全局响应拦截器** — `TransformInterceptor` 统一包装为 `{ success, data, message }`
8. **Swagger** — 访问 `http://localhost:4000/api/docs`

**AppModule** (`apps/api/src/app.module.ts`) 注册的全局拦截器：

| 拦截器 | 职责 |
|--------|------|
| `LoggingInterceptor` | 请求日志记录 |
| `RequestContextInterceptor` | 注入用户上下文 (userId, tenantId, dataScope 等) 到 AsyncLocalStorage |
| `ApiAccessLogInterceptor` | API 访问日志审计 |

### 3.2 模块体系

`AppModule` 导入的所有业务模块：

| 模块 | 路径 | 职责 |
|------|------|------|
| `PrismaModule` | `prisma/` | 数据库连接与 Prisma 扩展客户端 |
| `RedisModule` | `redis/` | Redis 连接与基础操作封装 |
| `StorageModule` | `storage/` | S3 兼容对象存储 (文件上传/预签名) |
| `AuthModule` | `auth/` | 认证 (登录/注册/验证码/加解密) |
| `SysMenuModule` | `sys/menu/` | 菜单管理 |
| `SysRoleModule` | `sys/role/` | 角色管理 |
| `SysUserModule` | `sys/user/` | 用户管理 |
| `SysTenantModule` | `sys/tenant/` | 租户管理 |
| `SysFileModule` | `sys/file/` | 文件与文件配置管理 |
| `SysNoticeModule` | `sys/notice/` | 通知公告管理 |
| `DeptModule` | `sys/dept/` | 部门管理 |
| `PostModule` | `sys/post/` | 岗位管理 |
| `DictModule` | `sys/dict/` | 字典管理 |
| `ConfigModule` | `sys/config/` | 系统配置 (分组配置 + 密码策略) |
| `EmailModule` | `sys/email/` | 邮件发送 (BullMQ 异步队列) |
| `SmsModule` | `sys/sms/` | 短信发送 (BullMQ 异步队列 + 多 Provider) |
| `PushModule` | `sys/push/` | 消息推送 |
| `PaymentModule` | `sys/payment/` | 支付集成 (支付宝/微信/Console) |
| `WechatModule` | `sys/wechat/` | 微信集成 |
| `LogModule` | `sys/log/` | 登录日志 + 操作日志 |
| `JobModule` | `sys/job/` | 定时任务 (BullMQ 可重复任务) |
| `MonitorModule` | `sys/monitor/` | 运维监控 (服务器/缓存/在线用户/API日志/SSH) |
| `DashboardModule` | `dashboard/` | 仪表盘数据 |
| `ChatModule` | `sys/chat/` | 实时聊天 (私聊/群聊) |

### 3.3 认证与授权

#### 认证流程

```
客户端 ──► POST /api/auth/login ──► AuthController.login()
                                          │
                                          ▼
                                    AuthService.login()
                                          │
                            ┌─────────────┼─────────────┐
                            ▼             ▼             ▼
                    PasswordStrategy  SmsStrategy  (可扩展)
                            │             │
                            ▼             ▼
                      验证密码/验证码 → 定位用户 → 检查安全策略
                            │
                            ▼
                    generateTokenAndSession()
                            │
                            ▼
                    JWT 签发 + Redis 会话创建 → 返回 { token, user }
```

**关键类**:

| 类 | 文件 | 职责 |
|----|------|------|
| `AuthService` | `auth/auth.service.ts` | 登录/注册/登出/验证码/重置密码的核心业务逻辑 |
| `AuthController` | `auth/auth.controller.ts` | 认证相关 HTTP 端点 |
| `CryptoService` | `auth/crypto.service.ts` | RSA/AES 加解密服务 |
| `CaptchaService` | `auth/captcha.service.ts` | 图形验证码生成与校验 |
| `LoginAttemptService` | `auth/login-attempt.service.ts` | 登录尝试限制 |
| `JwtStrategy` | `auth/strategies/jwt.strategy.ts` | JWT 认证策略 + req.user 构建 |
| `PasswordStrategy` | `auth/strategies/password.strategy.ts` | 密码登录策略 |
| `SmsStrategy` | `auth/strategies/sms.strategy.ts` | 短信验证码登录策略 |

**登录策略模式**: `AuthService` 通过 `Map<string, LoginStrategy>` 维护策略注册表，支持 `password` 和 `sms` 两种登录方式，可通过实现 `LoginStrategy` 接口扩展。

#### JWT 认证链

```
请求 ──► JwtAuthGuard ──► JwtStrategy.validate()
                                │
                                ▼
                    单次嵌套查询: User → Roles → RoleMenus
                                │
                                ▼
                    构建 AuthUser { id, roles, permissions, isSuperAdmin, tenantId, dataScope, ... }
                                │
                                ▼
                    会话闸门校验 (jti → Redis session)
                                │
                                ▼
                    req.user = AuthUser
```

**`AuthUser` 接口** (`auth/strategies/jwt.strategy.ts`):

```typescript
interface AuthUser {
  id: number;
  username: string;
  roles: string[];           // 角色码列表 (如 "super_admin", "admin")
  permissions: string[];     // 权限码列表 (如 "sys:user:create")
  isSuperAdmin: boolean;     // 超级管理员标记
  tenantId?: number | null;  // 租户 ID
  deptId?: number | null;    // 部门 ID
  dataScope?: number;        // 数据权限范围 (1-5)
  authorizedDeptIds?: number[]; // 自定义数据权限授权的部门 ID
  jti?: string;              // JWT 唯一标识 (会话闸门)
}
```

#### 权限守卫

`PermissionsGuard` (`common/guards/permissions.guard.ts`):

- 通过 `@Permissions()` 装饰器声明所需权限码
- 超级管理员自动放行
- 普通用户检查 `req.user.permissions` 是否包含所有所需权限

### 3.4 传输加解密

**架构**: RSA 2048 位非对称加密 (请求) + AES-256-GCM 对称加密 (响应)

```
前端                                后端
  │                                  │
  │  1. GET /api/crypto/config       │
  │  ◄── { enabled, publicKey }      │
  │                                  │
  │  2. RSA 公钥加密密码             │
  │  ──► POST /api/auth/login        │
  │      { password: RSA(明文) }     │──► CryptoService.decrypt()
  │                                  │     RSA 私钥解密
  │                                  │
  │  3. AES-256-GCM 响应加密         │
  │  ◄── { data: "IV.Ciphertext" }  │◄── CryptoService.encryptResponse()
  │                                  │
  │  4. 前端 AES 解密响应            │
```

**`CryptoService`** (`auth/crypto.service.ts`) 关键方法:

| 方法 | 说明 |
|------|------|
| `isEnabled()` | 检查安全配置是否启用加密 |
| `getPublicKey()` | 获取 RSA 公钥 (优先数据库配置，降级内存备用) |
| `decrypt(encryptedData)` | RSA 私钥解密请求数据 (PKCS#1 填充) |
| `encrypt(data)` | RSA 公钥加密数据 |
| `encryptResponse(data)` | AES-256-GCM 加密响应报文，格式: `Base64(IV) + "." + Base64(Ciphertext + 16字节Tag)` |
| `regenerateAndPersist()` | 重新生成 RSA 密钥对并持久化到数据库 |

**前端加密**: `encryptPassword()` (`apps/web/src/lib/crypto.ts`) — 动态 `await import("jsencrypt")` 避免 SSR 报错。

### 3.5 数据层 (Prisma)

**`PrismaService`** (`prisma/prisma.service.ts`) 是整个数据层的核心，通过 Prisma 7 的 `$extends` 机制实现了三大横切关注点的自动注入：

#### 多租户隔离

```typescript
// 自动注入 where.tenantId (读/写) 和 data.tenantId (写)
// 超级管理员和未认证流程跳过
if (enforceTenant) {
  qArgs.where.tenantId = ctx.tenantId;  // 读操作
  qArgs.data.tenantId = ctx.tenantId;   // 写操作
}
```

**租户模型白名单** (`ModelsWithTenant`): SysUser, SysRole, SysDept, SysPost, SysDictType, SysLoginLog, SysOperLog, SysJob, SysJobLog, SysFileConfig, SysFileGroup, SysFile, SysNotice, SysChatGroup, SysChatGroupMember, SysChatGroupMessage, SysChatMessage

**注意**: `SysDictData` 和 `SysUserNotice` 没有 `tenantId` 列，不可注入。

#### 逻辑删除

```typescript
// delete / deleteMany 自动转换为 update / updateMany { deleted: 1 }
// 读操作自动过滤 where.deleted = 0
```

**逻辑删除模型白名单** (`ModelsWithDeleted`): SysUser, SysRole, SysMenu, SysDept, SysPost, SysDictType, SysDictData, SysJob, SysNotice, SysServer

#### 数据权限范围 (DataScope)

| dataScope | 含义 | 过滤逻辑 |
|-----------|------|---------|
| 1 | 全部数据 | 无过滤 |
| 2 | 自定义 | `deptId IN authorizedDeptIds` |
| 3 | 本部门 | `deptId = ctx.deptId` |
| 4 | 本部门及以下 | `deptId IN getAllSubDeptIds(ctx.deptId)` |
| 5 | 仅本人 | `id = ctx.userId` 或 `createBy = ctx.userId` |

#### 审计字段自动注入

- **create / createMany**: 自动注入 `createBy = ctx.userId`
- **update / updateMany**: 自动注入 `updateBy = ctx.userId`
- **delete / deleteMany** (逻辑删除): 自动注入 `updateBy = ctx.userId`

### 3.6 通用基础设施

#### 统一响应格式

**成功响应** — `TransformInterceptor`:

```typescript
{ success: true, data: T, message: "ok" }
```

**错误响应** — `AllExceptionsFilter`:

```typescript
{
  success: false,
  data: null,
  message: "错误信息",
  statusCode: 400,
  timestamp: "2026-05-31T...",
  path: "/api/..."
}
```

#### 请求上下文

**`RequestContext`** (`common/context/request-context.ts`):

基于 `AsyncLocalStorage` 的请求上下文，由 `RequestContextInterceptor` 自动注入：

```typescript
interface UserContext {
  userId: number;
  deptId: number;
  tenantId: number;
  dataScope: number;
  authorizedDeptIds: number[];
  isSuperAdmin: boolean;
}
```

业务层通过 `RequestContext.get()` 获取当前上下文，Prisma 扩展自动消费。

#### CRUD 基类

**`BaseCrudService`** (`common/services/base-crud.service.ts`):

```typescript
abstract class BaseCrudService {
  protected abstract get delegate(): CrudDelegate;  // 子类提供 Prisma 模型委托
  protected async paginate<T>(args): Promise<PaginatedResult<T>>;  // 通用分页
  protected async findOneOrThrow<T>(id): Promise<T>;  // 查不到即抛 NotFoundException
}
```

#### 装饰器

| 装饰器 | 文件 | 说明 |
|--------|------|------|
| `@CurrentUser(field?)` | `common/decorators/current-user.decorator.ts` | 从 `req.user` 提取字段 |
| `@Permissions(...codes)` | `common/decorators/permissions.decorator.ts` | 声明所需权限码 |

#### DTO 校验

所有入参 DTO 使用 `class-validator` 装饰器，全局 `ValidationPipe` 配置：
- `whitelist: true` — 自动剥离未装饰字段
- `forbidNonWhitelisted: true` — 拒绝多余字段
- `transform: true` — 自动类型转换

通用分页 DTO (`common/dto/pagination.dto.ts`): `page`, `pageSize`

### 3.7 系统管理模块 (sys/)

#### 配置模块 (`sys/config/`)

**双层缓存架构** — `SystemConfigService`:

```
业务层 ──► SystemConfigService.get(groupCode)
                │
                ▼
          进程内 Map 缓存 (memCache)
                │ miss
                ▼
          Redis 缓存 (sys:config:cache:{groupCode})
                │ miss
                ▼
          PostgreSQL (SysConfigGroup 表)
                │
                ▼
          合并默认值 (CONFIG_DEFAULTS) → 返回强类型配置
```

**跨实例缓存失效**: 通过 Redis Pub/Sub (`sys:config:invalidate` 频道) 广播失效消息。

**配置分组**:

| groupCode | 类型 | 说明 |
|-----------|------|------|
| `system` | `SystemConfigValues` | 站点名称/Logo/水印/页脚等 |
| `login` | `LoginConfigValues` | 验证码开关/类型/记住我 |
| `register` | `RegisterConfigValues` | 注册开关/邮箱校验/手机校验/审核 |
| `password` | `PasswordConfigValues` | 密码长度/复杂度要求 |
| `security` | `SecurityConfigValues` | 加密开关/单设备登录/Token TTL |
| `email` | `EmailConfigValues` | SMTP 配置 |
| `emailTemplate` | `EmailTemplateConfigValues` | 邮件模板 |
| `sms` | `SmsConfigValues` | 短信 Provider 配置 |
| `push` | `PushConfigValues` | 推送配置 |
| `thirdParty` | `ThirdPartyConfigValues` | 第三方登录配置 |
| `payment` | `PaymentConfigValues` | 支付配置 |
| `wechatMp` | `WechatMpConfigValues` | 微信公众号配置 |
| `wechatMini` | `WechatMiniProgramConfigValues` | 微信小程序配置 |

**公开配置端点** — `PublicConfigController`: 返回无密文的安全配置子集，供未登录页面消费。

#### 邮件模块 (`sys/email/`)

- `EmailService`: 邮件发送服务，支持模板渲染
- `EmailConsumer`: BullMQ 队列消费者，异步处理邮件发送任务
- 未配置 SMTP 时使用 `jsonTransport` 兜底打日志

#### 短信模块 (`sys/sms/`)

- `SmsService`: 短信发送服务
- `SmsConsumer`: BullMQ 队列消费者
- **Provider 体系**: `AliyunSmsProvider`, `TencentSmsProvider`, `ConsoleSmsProvider` (本地开发)

#### 支付模块 (`sys/payment/`)

- **Provider 体系**: `AlipayProvider`, `WechatpayProvider`, `ConsoleProvider` (测试)
- `PaymentService`: 统一支付接口

#### 文件模块 (`sys/file/`)

- `FileService`: 文件上传/下载
- `FileConfigService`: 存储配置管理 (local/minio/aliyun)
- `FileGroupService`: 文件分组管理
- `StorageService` (`storage/`): S3 兼容对象存储操作 (上传/预签名 URL)

### 3.8 WebSocket 网关

#### ChatGateway (`sys/chat/chat.gateway.ts`)

- **路径**: `/chat`
- **认证**: URL 参数 `token` 传递 JWT
- **租户隔离**: 消息推送校验发送方与接收方属于同一租户
- **静态方法** `ChatGateway.sendToUser(userId, event, data)`: 供 HTTP 路由触发实时推送

| 事件 | 方向 | 说明 |
|------|------|------|
| `private_msg` | C→S→C | 私聊消息 (含黑名单检查) |
| `group_msg` | C→S→C | 群聊消息 (含禁言检查) |
| `unread` | S→C | 未读计数推送 (通知+聊天) |
| `ping/pong` | C↔S | 心跳 |

#### SshGateway (`sys/monitor/ssh.gateway.ts`)

- **路径**: `/ssh`
- **认证**: URL 参数 `token` + `serverId`
- **实现**: 使用 `ssh2` 库建立真实 SSH 连接
- **支持**: 窗口尺寸调整 (`resize` 指令)、xterm-256color 终端

### 3.9 分布式任务队列 (BullMQ)

**`JobService`** (`sys/job/job.service.ts`):

```
启动时:
  1. 清空 Redis 中所有旧可重复任务
  2. 从数据库加载 status=1 的任务
  3. 逐个注册到 BullMQ (addBullJob)

运行时:
  - 创建/更新任务 → 同步注册/更新 BullMQ repeatable job
  - 删除/停用任务 → 从 BullMQ 移除
  - 立即执行 → 分发一次性任务到队列
```

**Cron 校验**: 注册前使用 `cron` 库的 `CronJob` 构造器预校验，非法表达式抛 `BadRequestException`。

**`JobConsumer`** (`sys/job/job.consumer.ts`): BullMQ 队列消费者，执行任务并记录 `SysJobLog`。

---

## 4. 前端架构 (Next.js)

### 4.1 技术栈与构建

| 类别 | 技术 |
|------|------|
| 框架 | Next.js 16 (App Router) |
| UI 库 | React 19 |
| 样式 | Tailwind CSS 4 |
| 组件库 | shadcn/ui (Base UI) |
| 状态管理 | Zustand 5 + TanStack React Query 5 |
| 表格 | TanStack React Table 8 |
| 图表 | Recharts 3 |
| HTTP | Axios |
| 国际化 | i18next + react-i18next |
| 图标 | Lucide React |
| 动画 | Motion (Framer Motion) |
| 终端 | xterm.js |
| 流程图 | @xyflow/react |

### 4.2 路由体系

```
src/app/
├── layout.tsx                    # 根布局
├── page.tsx                      # 首页 (重定向)
│
├── (auth)/                       # 公开页面 (无需认证)
│   ├── layout.tsx
│   ├── sign-in/page.tsx          # 登录
│   ├── sign-up/page.tsx          # 注册
│   └── forgot-password/page.tsx  # 忘记密码
│
├── (authenticated)/              # 认证页面 (需登录 + 路由守卫)
│   ├── layout.tsx                # 认证布局 + 路由守卫
│   ├── dashboard/                # 仪表盘
│   │   ├── overview/page.tsx     # 总览
│   │   └── analytics/page.tsx    # 分析
│   ├── system/                   # 系统管理
│   │   ├── user/                 # 用户管理
│   │   ├── role/                 # 角色管理
│   │   ├── menu/                 # 菜单管理
│   │   ├── dept/                 # 部门管理 (org/dept)
│   │   ├── dict/                 # 字典管理
│   │   ├── config/               # 系统配置
│   │   ├── notice/               # 通知公告
│   │   ├── file/                 # 文件管理
│   │   ├── file-config/          # 存储配置
│   │   ├── tenant/               # 租户管理
│   │   └── chat/                 # 即时聊天
│   ├── org/                      # 组织管理
│   │   ├── dept/                 # 部门管理
│   │   └── post/                 # 岗位管理
│   ├── log/                      # 日志管理
│   │   ├── loginlog/             # 登录日志
│   │   └── operlog/              # 操作日志
│   ├── monitor/                  # 运维监控
│   │   ├── online/               # 在线用户
│   │   ├── server/               # 服务器监控
│   │   ├── job/                  # 定时任务
│   │   └── access-log/           # API 访问日志
│   ├── profile/                  # 个人中心
│   └── settings/                 # 系统设置
│
└── (errors)/                     # 错误页面
    ├── 401/page.tsx
    ├── 403/page.tsx
    └── 404/page.tsx
```

### 4.3 认证与路由守卫

**`(authenticated)/layout.tsx`** 实现了完整的认证与动态控权路由守卫：

1. **认证检查**: 未登录用户重定向到 `/sign-in`
2. **菜单加载**: 从 `/api/auth/info` 获取用户菜单树
3. **路径匹配**: 将菜单树扁平化为授权路径集合 `allowedPaths`
4. **权限判断**: 超级管理员放行所有路径；普通用户仅允许访问 `allowedPaths` 中的路径
5. **403 阻断**: 非授权路径原地显示 403 页面

### 4.4 API 层

#### 分层架构

```
业务组件
   │
   ▼
src/api/*.ts ──────────► 按后端 Controller 模块拆分的业务 API
   │                        (auth.ts, user.ts, role.ts, menu.ts, ...)
   ▼
src/lib/api.ts ────────► 纯 re-export 门面 (严禁书写业务 API 逻辑)
   │
   ▼
src/lib/api-client.ts ─► Axios 实例 + 拦截器 + 请求去重 + Token/TenantId 注入
```

#### `api-client.ts` 核心功能

| 功能 | 说明 |
|------|------|
| **请求拦截器** | 自动注入 `Authorization: Bearer <token>` 和 `X-Tenant-Id` 头 |
| **响应拦截器** | 自动处理 401 (清除 Token + 重置状态) 和业务错误 (toast 提示) |
| **请求去重** | GET 请求相同 URL + 参数自动合并为一次 (可通过 `disableDuplicate: true` 跳过) |
| **`unwrap<T>()`** | 统一解包后端业务信封 `{ success, data, message }`，业务层只拿裸数据 |
| **可配置** | `skipBusinessError` / `skipErrorHandler` / `disableDuplicate` |

#### 前端加密

`encryptPassword()` (`src/lib/crypto.ts`):
- 异步获取后端加密配置
- 动态 `await import("jsencrypt")` 避免 SSR 报错
- 启用时 RSA 公钥加密密码，未启用时返回原密码

### 4.5 状态管理

**Zustand** — 全局状态 (`src/stores/`):

- `auth-store`: 认证状态 (user, token, menus, permissions, roles)
- 其他业务 Store

**TanStack React Query** — 服务端状态:
- 用于数据获取、缓存和同步

### 4.6 组件体系

```
src/components/
├── ui/                    # 基础 UI 组件 (shadcn/ui 体系, 60+ 组件)
│   ├── button.tsx
│   ├── dialog.tsx
│   ├── table.tsx
│   ├── sidebar.tsx
│   └── ...
├── layout/                # 布局组件
│   ├── components/        # 布局子组件
│   │   ├── app-sidebar.tsx       # 应用侧边栏
│   │   ├── app-header.tsx        # 应用头部
│   │   ├── authenticated-layout.tsx  # 认证后布局
│   │   ├── nav-group.tsx         # 导航分组
│   │   ├── nav-link-item.tsx     # 导航链接项
│   │   └── ...
│   ├── config/            # 布局配置
│   └── lib/               # 布局工具
├── data-table/            # 数据表格通用组件
│   ├── toolbar.tsx               # 工具栏 (搜索/筛选/列显隐)
│   ├── faceted-filter.tsx        # 分面筛选器
│   ├── column-header.tsx         # 排序列头
│   ├── bulk-actions.tsx          # 批量操作
│   └── ...
├── shared/                # 跨模块共享业务组件
│   ├── permission-button.tsx     # 权限按钮
│   ├── emoji-picker.tsx          # Emoji 选择器
│   ├── file-preview-dialog.tsx   # 文件预览对话框
│   └── timeline.tsx              # 时间线
├── ai-elements/           # AI 交互元素组件集
└── [根级通用组件]          # 30+ 通用组件
    ├── command-menu.tsx          # 命令面板 (Cmd+K)
    ├── confirm-dialog.tsx        # 确认对话框
    ├── config-drawer.tsx         # 配置抽屉
    ├── date-picker.tsx           # 日期选择器
    ├── json-editor.tsx           # JSON 编辑器
    ├── language-switcher.tsx     # 语言切换器
    ├── notification-popover.tsx  # 通知弹窗
    ├── password-input.tsx        # 密码输入框
    ├── theme-toggle.tsx          # 主题切换
    └── ...
```

**Feature 组件** (`src/features/`):

按功能域组织的页面级业务组件，如 `auth/`, `chat/`, `log/`, `monitor/`, `errors/` 等。

### 4.7 国际化 (i18n)

**配置**:
- 库: `i18next` + `react-i18next` + `i18next-browser-languagedetector`
- 语言: `zh` (中文) + `en` (英文)
- 翻译文件: `src/i18n/locales/`
- 语言检测: 优先从 `localStorage` 读取

**Key 规范**: 必须使用英文点路径 (如 `t("system.chat.settings")`)，禁止使用中文作为 Key。

**同步命令**:
```bash
pnpm --filter @repo/web i18n:sync    # 项目根目录
pnpm i18n:sync                         # apps/web 目录
```

该命令自动执行: `i18n:extract` (扫描提取) → `i18n:translate` (自动翻译)

---

## 5. 共享包 (packages/)

### @repo/shared

**类型契约** (`packages/shared/src/types/index.ts`):

前后端共用的接口定义，与 Prisma Schema 和后端响应格式对齐：

| 接口 | 说明 |
|------|------|
| `ApiResponse<T>` | 统一响应信封 `{ success, data, message }` |
| `PaginationParams` | 分页查询参数 `{ page, pageSize }` |
| `PageResult<T>` | 分页响应 `{ items, total, page, pageSize, totalPages }` |
| `SysUser` | 用户信息 |
| `SysRole` | 角色信息 |
| `SysMenu` | 菜单信息 (含 children 递归) |
| `SysDept` | 部门信息 (含 children 递归) |
| `SysPost` | 岗位信息 |
| `SysDictType` / `SysDictData` | 字典类型/数据 |
| `SysConfigGroup` | 系统配置分组 |
| `SysTenant` | 租户信息 |
| `SysFileConfig` / `SysFileGroup` / `SysFile` | 文件相关 |
| `SysNotice` / `SysUserNotice` | 通知相关 |
| `ConfigValue` | 配置值递归 JSON 类型 |

**工具函数** (`packages/shared/src/utils/index.ts`):

| 函数 | 说明 |
|------|------|
| `sleep(ms)` | Promise 延时 |
| `classNames(...classes)` | 条件类名拼接 |

### @repo/config

共享的 ESLint 基础配置 (`eslint.base.mjs`) 和 TypeScript 配置 (`tsconfig.json`)。

---

## 6. 数据库设计

### 多 Schema 布局

PostgreSQL 使用 5 个 Schema 进行逻辑隔离：

| Schema | 包含的模型 | 说明 |
|--------|-----------|------|
| `sys` | SysUser, SysRole, SysMenu, SysDept, SysPost, SysDictType, SysDictData, SysConfigGroup, SysUserRole, SysRoleMenu, SysRoleDept, SysUserPost, SysTenant | 系统核心 |
| `file` | SysFileConfig, SysFileGroup, SysFile | 文件存储 |
| `message` | SysNotice, SysNoticeSendLog, SysUserNotice | 消息通知 |
| `chat` | SysChatGroup, SysChatGroupMember, SysChatGroupMessage, SysChatMessage, SysUserBlacklist | 即时聊天 |
| `monitor` | SysLoginLog, SysOperLog, SysJob, SysJobLog, SysApiAccessLog, SysServer, SysSmsLog | 监控审计 |

### 核心实体关系

```
SysTenant ─────────────────────────────────────────────┐
   │                                                    │
   ▼                                                    │
SysUser ──► SysUserRole ◄──► SysRole ──► SysRoleMenu ◄──► SysMenu
   │                            │                              │
   ├── SysUserPost ◄──► SysPost │                              │
   │                            ▼                              │
   └── SysDept ◄──── SysRoleDept                    (树形自引用)
        (树形自引用)
```

### 关键字段约定

| 字段 | 类型 | 说明 |
|------|------|------|
| `deleted` | `Int @default(0)` | 逻辑删除标记 (0-未删除, 1-已删除) |
| `tenantId` | `Int?` | 租户 ID (可空，部分模型无此字段) |
| `createBy` | `Int?` | 创建人 (数值型用户 ID) |
| `updateBy` | `Int?` | 更新人 (数值型用户 ID) |
| `status` | `Int @default(1)` | 状态 (0-禁用, 1-正常, 其他视模型而定) |
| `createdAt` | `DateTime @default(now())` | 创建时间 |
| `updatedAt` | `DateTime @updatedAt` | 更新时间 |

---

## 7. 依赖关系图

### 后端模块依赖

```
AppModule
├── ConfigModule (全局) ─── 环境变量
├── BullModule (全局) ───── Redis 连接
├── ScheduleModule (全局)
├── PrismaModule ────────── PostgreSQL
├── RedisModule ─────────── Redis
├── StorageModule ───────── S3 兼容存储
├── AuthModule
│   ├── EmailModule
│   ├── SmsModule
│   ├── PassportModule + JwtModule
│   └── exports: AuthService, JwtModule, CryptoService
├── SysUserModule ───── AuthModule
├── SysRoleModule
├── SysMenuModule
├── SysTenantModule
├── SysFileModule ──── StorageModule
├── SysNoticeModule
├── DeptModule
├── PostModule
├── DictModule
├── ConfigModule (sys/config)
├── EmailModule ────── BullMQ
├── SmsModule ──────── BullMQ
├── PushModule
├── PaymentModule
├── WechatModule
├── LogModule
├── JobModule ──────── BullMQ
├── MonitorModule
├── DashboardModule
└── ChatModule
```

### 前端数据流

```
用户交互
   │
   ▼
Page (app/ 路由)
   │
   ▼
Feature 组件 (features/)
   │
   ├──► Zustand Store (全局状态)
   │
   ├──► TanStack Query (服务端状态缓存)
   │
   ▼
API 函数 (api/*.ts)
   │
   ▼
api-client.ts (Axios + 拦截器 + 去重 + unwrap)
   │
   ▼
NestJS 后端 (/api/*)
```

---

## 8. 环境变量与部署

### 必需环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `JWT_SECRET` | JWT 签名密钥 (未配置拒绝启动) | — |
| `DATABASE_URL` | PostgreSQL 连接字符串 | — |
| `REDIS_HOST` | Redis 主机 | `127.0.0.1` |
| `REDIS_PORT` | Redis 端口 | `6379` |
| `REDIS_USERNAME` | Redis 用户名 | — |
| `REDIS_PASSWORD` | Redis 密码 | — |
| `CORS_ORIGIN` | CORS 允许源 | `http://localhost:3000` |
| `PORT` | 后端服务端口 | `4000` |
| `JWT_EXPIRES_IN` | JWT 默认过期时间 | `7d` |

### S3 存储配置 (可选)

| 变量 | 说明 |
|------|------|
| `S3_ENDPOINT` | S3 兼容端点 |
| `S3_REGION` | 区域 |
| `S3_ACCESS_KEY` | 访问密钥 |
| `S3_SECRET_KEY` | 秘密密钥 |
| `S3_BUCKET` | 桶名 |
| `S3_PUBLIC_URL` | 公开访问 URL |
| `S3_PUBLIC_READ` | 启用匿名只读策略 |

### 运行端口

| 服务 | 端口 | URL |
|------|------|-----|
| 前端 (Next.js) | 3000 | `http://localhost:3000` |
| 后端 (NestJS) | 4000 | `http://localhost:4000` |
| Swagger 文档 | 4000 | `http://localhost:4000/api/docs` |

---

## 9. 开发指南

### 快速启动

```bash
# 1. 安装依赖 (根目录)
pnpm install

# 2. 配置环境变量
cp apps/api/.env.example apps/api/.env
# 编辑 .env 填入真实配置

# 3. 初始化数据库
pnpm --filter @repo/api prisma:migrate
pnpm --filter @repo/api prisma:seed

# 4. 启动后端
pnpm --filter @repo/api dev

# 5. 启动前端
pnpm --filter @repo/web dev
```

### 常用命令

| 命令 | 说明 |
|------|------|
| `pnpm --filter @repo/api dev` | 启动后端开发服务器 |
| `pnpm --filter @repo/web dev` | 启动前端开发服务器 |
| `pnpm --filter @repo/api prisma:migrate` | 运行数据库迁移 |
| `pnpm --filter @repo/api prisma:seed` | 执行种子数据 |
| `pnpm --filter @repo/web i18n:sync` | 同步国际化翻译 |
| `pnpm --filter @repo/api build` | 构建后端 |
| `pnpm --filter @repo/web build` | 构建前端 |
| `pnpm --filter @repo/api lint` | 后端代码检查 |
| `pnpm --filter @repo/web lint` | 前端代码检查 |

### 新增业务模块清单

1. **后端**: 在 `apps/api/src/sys/` 下创建模块目录，包含 `module.ts`, `controller.ts`, `service.ts`, `dto/`
2. **Service**: 继承 `BaseCrudService`，实现 `delegate` getter
3. **DTO**: 使用 `class-validator` 装饰器，继承 `PaginationDto`
4. **Controller**: 使用 `@ApiTags` + `@ApiBearerAuth` + `@UseGuards(JwtAuthGuard, PermissionsGuard)`
5. **注册模块**: 在 `AppModule` 的 `imports` 中添加
6. **前端 API**: 在 `src/api/` 下创建对应文件，在 `src/lib/api.ts` 中 re-export
7. **前端页面**: 在 `src/app/(authenticated)/` 下创建路由目录和页面
8. **Feature 组件**: 在 `src/features/` 下创建对应功能域组件
9. **i18n**: 所有文本使用 `t('...')` 包裹，运行 `pnpm i18n:sync` 同步

### 关键约束

- **包管理器**: 仅使用 `pnpm`，严禁 `npm` 或 `yarn`
- **拒绝 Mock**: 所有功能必须真实实现，禁止硬编码旁路
- **API 门面**: `api.ts` 仅做 re-export，严禁书写业务逻辑
- **SSR 兼容**: 浏览器专属库 (如 `jsencrypt`) 必须动态导入
- **租户隔离**: 不可对 `SysDictData` / `SysUserNotice` 注入 `tenantId`
- **逻辑删除**: 不可在 Service 中手动追加 `deleted: 0`，由 Prisma 扩展自动处理
- **定时任务**: 必须使用 BullMQ，严禁 `SchedulerRegistry` 或 `setInterval`
- **i18n Key**: 必须使用英文点路径，禁止中文 Key
