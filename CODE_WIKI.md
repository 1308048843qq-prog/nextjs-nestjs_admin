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
   - 3.10 [对象存储 (StorageService)](#310-对象存储-storageservice)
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
│   │   │   ├── schema.prisma # 数据库模型定义 (5 Schema, 31 模型)
│   │   │   ├── seed.ts       # 种子数据
│   │   │   └── migrations/   # 数据库迁移
│   │   └── src/              # 后端源码
│   │       ├── main.ts       # 入口 (JWT校验/CORS/全局管道/拦截器/Swagger)
│   │       ├── app.module.ts # 根模块 (24个业务模块注册)
│   │       ├── auth/         # 认证模块 (登录/注册/验证码/加解密)
│   │       ├── common/       # 通用基础设施 (拦截器/守卫/装饰器/上下文/基类)
│   │       ├── dashboard/    # 仪表盘
│   │       ├── health/       # 健康检查
│   │       ├── prisma/       # Prisma 扩展客户端 (租户隔离/逻辑删除/数据权限/审计)
│   │       ├── redis/        # Redis 封装
│   │       ├── storage/      # S3 兼容对象存储
│   │       └── sys/          # 系统管理 (15个子模块)
│   └── web/                  # Next.js 前端 (@repo/web)
│       ├── scripts/          # i18n 自动翻译脚本
│       └── src/              # 前端源码
│           ├── api/          # 业务 API (按后端模块拆分, 20个文件)
│           ├── app/          # App Router 路由页面
│           ├── components/   # 组件库 (ui/layout/data-table/shared/ai-elements)
│           ├── config/       # 字体等配置
│           ├── context/      # React Context (主题/布局/方向/搜索)
│           ├── features/     # 功能域组件 (auth/chat/log/monitor/errors)
│           ├── i18n/         # 国际化 (zh/en)
│           ├── lib/          # 工具库 (api-client/crypto/api门面)
│           └── stores/       # Zustand Store
├── packages/
│   ├── shared/               # 前后端共享类型与工具 (@repo/shared)
│   │   └── src/
│   │       ├── types/index.ts    # 15+ 接口定义
│   │       ├── utils/index.ts    # sleep/classNames
│   │       └── index.ts         # 统一导出
│   └── config/               # 共享 ESLint/TS 配置 (@repo/config)
├── turbo.json                # Turborepo 构建流水线配置
├── AGENTS.md                 # AI Agent 开发规范
└── CODE_WIKI.md              # 本文档
```

### Workspace 依赖关系

```
@repo/api ──────► @repo/config (devDep)

@repo/web ──────► @repo/config (devDep)
                ► @repo/shared (dep: 共享类型契约)
```

> **注意**: `@repo/api` 不依赖 `@repo/shared`，后端拥有独立的类型定义 (`config.types.ts`)，与 Prisma generated types 对齐。

---

## 3. 后端架构 (NestJS)

### 3.1 启动与全局配置

**入口文件**: `apps/api/src/main.ts`

启动流程：

1. **JWT 密钥强制校验** — 若 `JWT_SECRET` 环境变量未配置，直接抛出错误拒绝启动
2. **BigInt 序列化兼容** — `BigInt.prototype.toJSON = () => Number(this)`，解决 Prisma BigInt 字段 JSON 序列化问题
3. **创建 NestFactory** — 注册 `WsAdapter` (WebSocket 适配器，基于 ws 库)
4. **全局前缀** — `api`，排除 `health` 端点
5. **CORS** — 允许源取自 `CORS_ORIGIN` (默认 `http://localhost:3000`)，启用 credentials
6. **全局异常过滤器** — `AllExceptionsFilter` 统一错误响应格式
7. **全局验证管道** — `ValidationPipe` (whitelist + transform + forbidNonWhitelisted)
8. **全局响应拦截器** — `TransformInterceptor` 统一包装为 `{ success, data, message }`
9. **Swagger** — 访问 `http://localhost:4000/api/docs`，Bearer Auth

**AppModule** (`apps/api/src/app.module.ts`) 注册的全局拦截器：

| 拦截器 | 执行顺序 | 职责 |
|--------|---------|------|
| `LoggingInterceptor` | 1 | 写操作审计日志 (POST/PUT/DELETE/PATCH → SysOperLog) |
| `RequestContextInterceptor` | 2 | 注入用户上下文 (userId, tenantId, dataScope 等) 到 AsyncLocalStorage |
| `ApiAccessLogInterceptor` | 3 | API 访问日志审计 (记录到 SysApiAccessLog) |

**全局基础设施** (BullModule + ConfigModule + ScheduleModule)：
- `BullModule.forRoot()` — 全局 Redis 连接，供 Email/Sms/Job 等模块的队列共享
- `NestConfigModule.forRoot({ isGlobal: true })` — 环境变量全局可注入
- `ScheduleModule.forRoot()` — NestJS 调度模块 (仅框架注册，业务定时任务走 BullMQ)

### 3.2 模块体系

`AppModule` 导入的所有业务模块：

| 模块 | 路径 | 职责 | 关键依赖 |
|------|------|------|---------|
| `PrismaModule` | `prisma/` | 数据库连接与 Prisma 扩展客户端 | PostgreSQL |
| `RedisModule` | `redis/` | Redis 连接与基础操作封装 | ioredis |
| `StorageModule` | `storage/` | S3 兼容对象存储 (上传/预签名/桶管理) | @aws-sdk/client-s3 |
| `AuthModule` | `auth/` | 认证 (登录/注册/验证码/加解密) | Prisma, Jwt, Email, Sms, Crypto |
| `SysMenuModule` | `sys/menu/` | 菜单管理 (树形CRUD) | Prisma |
| `SysRoleModule` | `sys/role/` | 角色管理 (权限分配/DataScope) | Prisma |
| `SysUserModule` | `sys/user/` | 用户管理 (含 ProfileController) | AuthModule |
| `SysTenantModule` | `sys/tenant/` | 租户管理 | Prisma |
| `SysFileModule` | `sys/file/` | 文件/文件配置/文件分组管理 | StorageModule |
| `SysNoticeModule` | `sys/notice/` | 通知公告管理 (多渠道推送) | Prisma |
| `DeptModule` | `sys/dept/` | 部门管理 (树形CRUD) | Prisma |
| `PostModule` | `sys/post/` | 岗位管理 | Prisma |
| `DictModule` | `sys/dict/` | 字典管理 (类型+数据) | Prisma |
| `ConfigModule` | `sys/config/` | 系统配置 (分组配置+密码策略+公开配置) | Prisma, Redis |
| `EmailModule` | `sys/email/` | 邮件发送 (BullMQ 异步队列) | BullMQ, nodemailer |
| `SmsModule` | `sys/sms/` | 短信发送 (BullMQ + 多 Provider) | BullMQ |
| `PushModule` | `sys/push/` | 消息推送 | Prisma |
| `PaymentModule` | `sys/payment/` | 支付集成 (支付宝/微信/Console) | Prisma |
| `WechatModule` | `sys/wechat/` | 微信集成 | Prisma |
| `LogModule` | `sys/log/` | 登录日志 + 操作日志 | Prisma |
| `JobModule` | `sys/job/` | 定时任务 (BullMQ 可重复任务) | BullMQ, cron |
| `MonitorModule` | `sys/monitor/` | 运维监控 (服务器/缓存/在线/API日志/SSH) | Prisma, ssh2 |
| `DashboardModule` | `dashboard/` | 仪表盘数据 | Prisma |
| `ChatModule` | `sys/chat/` | 实时聊天 (私聊/群聊/WebSocket) | Prisma, Jwt |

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
                            ├── 验证码校验 (captchaEnabled 时)
                            │   ├── slider: Redis 验证状态
                            │   ├── sms: Redis 短信验证码
                            │   └── math/text: CaptchaService
                            │
                            ├── 密码过期检查 (非超管, expireDays > 0)
                            │
                            ├── 单设备登录 (singleLogin → 踢旧会话)
                            │
                            └── 「记住我」选择 Token TTL
                                   │
                                   ▼
                          generateTokenAndSession()
                                   │
                                   ▼
                          JWT 签发 (jti=UUID) + Redis 会话创建 → 返回 { token, user }
```

**关键类**:

| 类 | 文件 | 职责 |
|----|------|------|
| `AuthService` | `auth/auth.service.ts` | 登录/注册/登出/验证码/重置密码的核心业务逻辑 |
| `AuthController` | `auth/auth.controller.ts` | 认证相关 HTTP 端点 |
| `CryptoService` | `auth/crypto.service.ts` | RSA/AES 加解密服务 (内存备用密钥 + 数据库持久化) |
| `CaptchaService` | `auth/captcha.service.ts` | 图形验证码生成 (svg-captcha) 与校验 |
| `LoginAttemptService` | `auth/login-attempt.service.ts` | 登录尝试限制 |
| `JwtStrategy` | `auth/strategies/jwt.strategy.ts` | JWT 认证策略 + req.user 构建 |
| `PasswordStrategy` | `auth/strategies/password.strategy.ts` | 密码登录策略 |
| `SmsStrategy` | `auth/strategies/sms.strategy.ts` | 短信验证码登录策略 |
| `LoginStrategy` | `auth/strategies/login-strategy.interface.ts` | 登录策略接口 (可扩展) |

**登录策略模式**: `AuthService` 通过 `Map<string, LoginStrategy>` 维护策略注册表，支持 `password` 和 `sms` 两种登录方式，可通过实现 `LoginStrategy` 接口扩展。

**注册流程**: 注册总开关 → 验证码校验 → 邮箱/手机验证码(可选) → 密码解密+强度校验 → 用户名唯一性 → 租户定位 → 创建用户(审核/直接启用) → 分配默认角色 → 欢迎邮件(尽力而为)

**重置密码**: 邮箱验证码校验 → 密码解密+强度校验 → 改密 → 踢出所有会话

#### JWT 认证链

```
请求 ──► JwtAuthGuard ──► JwtStrategy.validate()
                                │
                                ▼
                    单次嵌套查询: User → UserRoles → Role → RoleMenus → Menu
                                │
                                ├── 用户状态检查 (status !== 1 → 拒绝)
                                │
                                ├── 会话闸门校验 (jti → Redis session exists)
                                │   无 jti 或会话不存在 → 401
                                │
                                ├── 角色码提取: roles = userRoles.map(ur => ur.role.code)
                                │
                                ├── dataScope 计算: 取最高权限 (1>2>4>3>5)
                                │
                                ├── authorizedDeptIds: dataScope=2 时查 SysRoleDept
                                │
                                └── permissions: 收集所有 type=3 菜单的 permission 字段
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

- 通过 `@RequirePermissions()` 装饰器声明所需权限码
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
  │  2. 生成客户端 RSA-2048 密钥对    │
  │                                  │
  │  3. POST /api/crypto/exchange-key│
  │  ──► { clientPublicKey }         │──► CryptoService.encryptAesKeyForClient()
  │                                  │     用客户端公钥 RSA 加密 AES 密钥
  │  ◄── { encryptedAesKey }         │◄──
  │                                  │
  │  4. 客户端私钥解密 → AES 密钥     │
  │                                  │
  │  5. RSA 公钥加密密码              │
  │  ──► POST /api/auth/login        │
  │      { password: RSA(明文) }     │──► CryptoService.decrypt()
  │                                  │     RSA 私钥解密 (PKCS#1 填充)
  │                                  │
  │  6. AES-256-GCM 响应加密         │
  │  ◄── { data: "IV.Ciphertext" }  │◄── CryptoService.encryptResponse()
  │                                  │
  │  7. 前端 AES-GCM 解密响应        │
  │     (api-client 拦截器自动解密)   │
```

**`CryptoService`** (`auth/crypto.service.ts`) 密钥管理策略：

```
启动时 (onModuleInit):
  ├── generateKeyPairMem()  → 内存生成 RSA 2048 密钥对 (备用)
  └── generateAesKeyMem()   → 内存生成 AES-256 密钥 (响应加密)

运行时密钥选择:
  ├── 读取密钥 → 优先 SystemConfigService.getSecurity() (数据库持久化)
  │              └── 有配置 → 使用数据库中的公私钥
  └── 无配置 → 降级使用内存备用密钥

regenerateAndPersist():
  ├── 重新生成 RSA 密钥对 + AES 密钥
  ├── 写入数据库 security 配置组
  └── 触发缓存失效 (跨实例同步)
```

关键方法:

| 方法 | 说明 |
|------|------|
| `isEnabled()` | 检查安全配置是否启用加密 |
| `getPublicKey()` | 获取 RSA 公钥 (优先数据库配置，降级内存备用) |
| `decrypt(encryptedData)` | RSA 私钥解密请求数据 (PKCS#1 填充) |
| `encrypt(data)` | RSA 公钥加密数据 |
| `encryptResponse(data)` | AES-256-GCM 加密响应报文，格式: `Base64(IV) + "." + Base64(Ciphertext + 16字节Tag)` |
| `getEncryptedAesKey()` | 获取 AES 密钥 (已用服务端公钥 RSA 加密) |
| `encryptAesKeyForClient(clientPublicKey)` | 用客户端 RSA 公钥加密 AES 密钥 (供安全密钥交换) |
| `rsaEncryptWithPublicKey(data, publicKeyPem)` | RSA 公钥加密通用方法 (私有) |
| `refreshKeyPair()` | 仅刷新内存密钥 (不持久化) |
| `regenerateAndPersist()` | 重新生成 RSA 密钥对并持久化到数据库 |

**前端加密**: `encryptPassword()` (`apps/web/src/lib/crypto.ts`) — 动态 `await import("jsencrypt")` 避免 SSR 报错，公钥格式化为 PEM 后加密。

### 3.5 数据层 (Prisma)

**`PrismaService`** (`prisma/prisma.service.ts`) 是整个数据层的核心，通过 Prisma 7 的 `$extends` 机制实现了四大横切关注点的自动注入。

**架构设计**: 使用 `Proxy` 代理模式，将对 `PrismaService` 的属性访问透明路由给 `extendedClient`，使业务层无感知，仍然调用 `this.prisma.sysUser.findMany`。

#### 多租户隔离

```typescript
// 自动注入 where.tenantId (读/写) 和 data.tenantId (写)
// 超级管理员和未认证流程跳过
const enforceTenant = hasTenant && !ctx.isSuperAdmin && ctx.userId !== 0;
if (enforceTenant) {
  qArgs.where.tenantId = ctx.tenantId;  // 读 + 条件写
  qArgs.data.tenantId = ctx.tenantId;   // 创建写
}
```

**租户模型白名单** (`ModelsWithTenant`): SysUser, SysRole, SysDept, SysPost, SysDictType, SysLoginLog, SysOperLog, SysJob, SysJobLog, SysFileConfig, SysFileGroup, SysFile, SysNotice, SysChatGroup, SysChatGroupMember, SysChatGroupMessage, SysChatMessage

**安全注意**: `SysDictData` 和 `SysUserNotice` 没有 `tenantId` 列，不可注入。必须在 Service 层通过级联校验或关联查询实现安全隔离。

#### 逻辑删除

```typescript
// delete / deleteMany 自动转换为 update / updateMany { deleted: 1 }
// 读操作自动过滤 where.deleted = 0
// 逻辑删除时自动注入 updateBy = ctx.userId
```

**逻辑删除模型白名单** (`ModelsWithDeleted`): SysUser, SysRole, SysMenu, SysDept, SysPost, SysDictType, SysDictData, SysJob, SysNotice, SysServer

**实现细节**: 逻辑删除通过基础(未扩展)委托执行 `baseClient[modelKey].update()`，避免重复触发扩展拦截器。

#### 数据权限范围 (DataScope)

| dataScope | 含义 | 过滤逻辑 | 适用模型 |
|-----------|------|---------|---------|
| 1 | 全部数据 | 无过滤 | — |
| 2 | 自定义 | `deptId IN authorizedDeptIds` | SysUser, SysDept |
| 3 | 本部门 | `deptId = ctx.deptId` | SysUser, SysDept |
| 4 | 本部门及以下 | `deptId IN getAllSubDeptIds(ctx.deptId)` | SysUser, SysDept |
| 5 | 仅本人 | `id = ctx.userId` 或 `createBy = ctx.userId` | SysUser + CreateByScopedModels |

**`__skipDataScope` 机制**: 仅跳过数据权限注入，仍保留租户隔离与逻辑删除过滤。用于递归子部门查询、公告分发等需越过本人数据权限但不可越租户的场景。

**`CreateByScopedModels`**: dataScope=5 时按 createBy 过滤的白名单模型 — SysJob, SysNotice, SysJobLog, SysOperLog, SysLoginLog。排除全局共享目录模型 (SysMenu/SysDictType/SysDictData)。

**`getAllSubDeptIds()`**: 递归获取指定部门及所有子部门 ID，使用扩展委托执行并带 `__skipDataScope: true` 避免无限递归。

#### 审计字段自动注入

| 操作 | 注入字段 | 适用模型 |
|------|---------|---------|
| create / createMany | `createBy = ctx.userId` | SysUser, SysRole, SysMenu, SysDept, SysPost, SysDictType, SysDictData, SysJob, SysNotice, SysServer |
| update / updateMany | `updateBy = ctx.userId` | SysUser, SysRole, SysMenu, SysDept, SysPost, SysDictType, SysDictData, SysJob, SysServer |
| delete / deleteMany (逻辑删除) | `updateBy = ctx.userId` | 同 update |

**注意**: SysFile/SysFileGroup/SysFileConfig 的 createBy 为 String 类型，由各自 Service 显式写入，不参与自动注入。

### 3.6 通用基础设施

#### 统一响应格式

**成功响应** — `TransformInterceptor` (`common/interceptors/transform.interceptor.ts`):

```typescript
{ success: true, data: T, message: "ok" }
```

**错误响应** — `AllExceptionsFilter` (`common/filters/http-exception.filter.ts`):

```typescript
{
  success: false,
  data: null,
  message: "错误信息",          // class-validator 数组消息自动 join("; ")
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

**`RequestContextInterceptor`** 注入逻辑：
1. 已登录用户 → 从 `req.user` (AuthUser) 提取完整上下文
2. 未登录用户 (如登录接口) → 尝试从 `X-Tenant-Id` Header 提取租户
3. 默认值: `userId=0, tenantId=0, dataScope=5, isSuperAdmin=false`

**非 Web 上下文使用**: BullMQ 消费者或定时任务中必须通过 `RequestContext.run(ctx, fn)` 包装，确保 Prisma 扩展的租户隔离和逻辑删除过滤正常生效。

业务层通过 `RequestContext.get()` 获取当前上下文，Prisma 扩展自动消费。

#### CRUD 基类

**`BaseCrudService`** (`common/services/base-crud.service.ts`):

```typescript
abstract class BaseCrudService {
  protected abstract get delegate(): CrudDelegate;  // 子类提供 Prisma 模型委托
  protected readonly notFoundMessage: string = "记录不存在";  // 可覆盖
  protected async paginate<T>(args: PaginateArgs): Promise<PaginatedResult<T>>;  // 通用分页
  protected async findOneOrThrow<T>(id: number, args?): Promise<T>;  // 查不到即抛 NotFoundException
}
```

**`PaginatedResult<T>`** — 与前端 `@repo/shared` 的 `PageResult<T>` 对齐:

```typescript
interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
```

#### 装饰器

| 装饰器 | 文件 | 说明 |
|--------|------|------|
| `@CurrentUser(field?)` | `common/decorators/current-user.decorator.ts` | 从 `req.user` 提取字段 |
| `@RequirePermissions(...codes)` | `common/decorators/permissions.decorator.ts` | 声明所需权限码 |

#### 守卫

| 守卫 | 文件 | 说明 |
|------|------|------|
| `JwtAuthGuard` | `common/guards/jwt-auth.guard.ts` | JWT 认证守卫 (全局/控制器级) |
| `PermissionsGuard` | `common/guards/permissions.guard.ts` | 权限校验守卫 (配合 @Permissions) |

#### DTO 校验

所有入参 DTO 使用 `class-validator` 装饰器，全局 `ValidationPipe` 配置：
- `whitelist: true` — 自动剥离未装饰字段
- `forbidNonWhitelisted: true` — 拒绝多余字段
- `transform: true` — 自动类型转换

通用分页 DTO (`common/dto/pagination.dto.ts`): `page`, `pageSize`

### 3.7 系统管理模块 (sys/)

#### 配置模块 (`sys/config/`)

**双层缓存架构** — `SystemConfigService` (`sys/config/system-config.service.ts`):

```
业务层 ──► SystemConfigService.get(groupCode)
                │
                ▼
          进程内 Map 缓存 (memCache)
                │ miss
                ▼
          Redis 缓存 (sys:config:cache:{groupCode}, TTL=3600s)
                │ miss
                ▼
          PostgreSQL (SysConfigGroup 表)
                │
                ▼
          合并默认值 (CONFIG_DEFAULTS, deepMerge) → 返回强类型配置
```

**跨实例缓存失效**: 通过 Redis Pub/Sub (`sys:config:invalidate` 频道) 广播失效消息。使用 `duplicate()` 创建专用订阅连接（ioredis 限制：已订阅的连接无法执行普通命令）。

**缓存预热**: `onModuleInit` 时调用 `refreshAll()` 从数据库全量加载所有分组到进程内缓存 + Redis。

**配置分组**:

| groupCode | 类型 | 说明 |
|-----------|------|------|
| `system` | `SystemConfigValues` | 站点名称/Logo/水印/页脚等 |
| `login` | `LoginConfigValues` | 验证码开关/类型/记住我 |
| `register` | `RegisterConfigValues` | 注册开关/邮箱校验/手机校验/审核 |
| `password` | `PasswordConfigValues` | 密码长度/复杂度要求/过期天数 |
| `security` | `SecurityConfigValues` | 加密开关/单设备登录/Token TTL/禁用DevTools |
| `email` | `EmailConfigValues` | SMTP 配置 |
| `emailTemplate` | `EmailTemplateConfigValues` | 邮件模板 |
| `sms` | `SmsConfigValues` | 短信 Provider 配置 |
| `storage` | — (空默认值) | 存储设置 (配置由 SysFileConfig 表管理) |
| `push` | `PushConfigValues` | 推送配置 |
| `thirdParty` | `ThirdPartyConfigValues` | 第三方登录配置 |
| `payment` | `PaymentConfigValues` | 支付配置 |
| `wechatMp` | `WechatMpConfigValues` | 微信公众号配置 |
| `wechatMini` | `WechatMiniProgramConfigValues` | 微信小程序配置 |

**其他服务**:

| 类 | 职责 |
|----|------|
| `ConfigService` | 配置 CRUD (更新时触发缓存失效) |
| `PasswordPolicyService` | 密码强度校验 (长度/大小写/数字/特殊字符) |
| `PublicConfigController` | 返回无密文的安全配置子集，供未登录页面消费 |

#### 邮件模块 (`sys/email/`)

- `EmailService`: 邮件发送服务，支持模板渲染 (`sendByTemplate`)
- `EmailConsumer`: BullMQ 队列消费者 (`sys_email` 队列)，异步处理邮件发送任务
- 未配置 SMTP 时使用 `jsonTransport` 兜底打日志 (不阻断业务)

#### 短信模块 (`sys/sms/`)

- `SmsService`: 短信发送服务，`enqueue()` 投递到 BullMQ
- `SmsConsumer`: BullMQ 队列消费者 (`sys_sms` 队列)
- **Provider 体系**: `AliyunSmsProvider`, `TencentSmsProvider`, `ConsoleSmsProvider` (本地开发打日志)
- **短信日志**: 每次发送记录到 `SysSmsLog` (monitor Schema)

#### 支付模块 (`sys/payment/`)

- **Provider 体系**: `AlipayProvider`, `WechatpayProvider`, `ConsoleProvider` (测试)
- `PaymentService`: 统一支付接口

#### 文件模块 (`sys/file/`)

- `FileService`: 文件上传/下载/列表
- `FileConfigService`: 存储配置管理 (local/minio/aliyun)，master=1 为当前活跃配置
- `FileGroupService`: 文件分组管理
- `StorageService` (`storage/`): S3 兼容对象存储操作 (详见 3.10)

#### 监控模块 (`sys/monitor/`)

| 类 | 职责 |
|----|------|
| `ServerService` | 服务器信息 (CPU/内存/磁盘) |
| `ServerManagerService` | SSH 服务器配置 CRUD |
| `CacheService` | Redis 缓存管理 (scanStream 列出 key/批量清除) |
| `SessionService` | 在线会话管理 (Redis 存储, jti → session) |
| `OnlineController` | 在线用户列表/强退 |
| `ApiAccessLogService` | API 访问日志查询 |
| `SshGateway` | 在线 SSH 终端 (WebSocket) |

#### 通知模块 (`sys/notice/`)

- `NoticeService`: 通知公告 CRUD + 发布 (多渠道: 站内/邮件/短信/推送)
- `SysUserNotice`: 用户通知关联 (已读/未读状态)
- 发布时通过 `ChatGateway.sendToUser()` 实时推送未读计数

#### 聊天模块 (`sys/chat/`)

- `ChatService`: 消息持久化/黑名单检查/禁言检查/群成员查询
- `ChatGateway`: WebSocket 网关 (详见 3.8)

### 3.8 WebSocket 网关

#### ChatGateway (`sys/chat/chat.gateway.ts`)

- **路径**: `/chat`
- **认证**: URL 参数 `token` 传递 JWT，连接时 `jwtService.verify()` 校验
- **租户隔离**: 消息推送校验 `receiverClient.tenantId === senderTenantId`
- **静态方法** `ChatGateway.sendToUser(userId, event, data)`: 供 HTTP 路由触发实时推送 (解耦)
- **连接管理**: `static readonly clients = Map<userId, { socket, tenantId }>`，同一用户仅保留最新连接
- **数据库操作**: 所有消息持久化通过 `RequestContext.run(ctx, fn)` 包装，确保 Prisma 扩展生效

| 事件 | 方向 | 说明 |
|------|------|------|
| `private_msg` | C→S→C | 私聊消息 (含黑名单检查) |
| `group_msg` | C→S→C | 群聊消息 (含禁言检查，广播给所有在线群成员) |
| `unread` | S→C | 未读计数推送 (通知+聊天，每次消息后自动推送) |
| `ping` | C→S | 心跳请求 (服务端回复 pong) |

**断连安全**: `handleDisconnect` 检查 `existing.socket === client`，防止旧连接的 close 事件误删新连接。

#### SshGateway (`sys/monitor/ssh.gateway.ts`)

- **路径**: `/ssh`
- **认证**: URL 参数 `token` + `serverId`
- **实现**: 使用 `ssh2` 库建立真实 SSH 连接 (纯 JS，无原生编译依赖)
- **支持**: 窗口尺寸调整 (`{"type":"resize","cols":80,"rows":24}`)、xterm-256color 终端
- **连接配置**: 支持密码认证 (authType=1) 和密钥认证 (authType=2，含 passphrase)
- **生命周期**: WebSocket 断开时自动关闭 SSH 连接和 Shell 流

### 3.9 分布式任务队列 (BullMQ)

**`JobService`** (`sys/job/job.service.ts`):

```
启动时 (onModuleInit):
  1. 清空 Redis 中所有旧可重复任务 (getRepeatableJobs → removeRepeatableByKey)
  2. 从数据库加载 status=1 的任务
  3. 逐个注册到 BullMQ (addBullJob)

运行时:
  - 创建任务 → 写入DB + 注册 BullMQ repeatable job
  - 更新任务 → 移除旧 job → 写入DB + 注册新 job
  - 删除任务 → 移除 BullMQ job + 逻辑删除
  - 启停任务 → changeStatus → 注册/移除 BullMQ job
  - 立即执行 → jobQueue.add() 分发一次性任务 (不阻塞进程)
```

**Cron 校验**: 注册前使用 `cron` 库的 `CronJob` 构造器预校验，非法表达式抛 `BadRequestException`。

**`JobConsumer`** (`sys/job/job.consumer.ts`): BullMQ 队列消费者 (`sys_job` 队列)，执行任务并记录 `SysJobLog` (startTime/stopTime/status/exceptionInfo)。

**任务统计**: `getStats()` 返回总成功/失败计数 + 最近7天每日执行趋势。

### 3.10 对象存储 (StorageService)

**`StorageService`** (`storage/storage.service.ts`):

```
配置加载 (DB 优先, ENV 兜底):
  ├── loadFromDb() → SysFileConfig 表 master=1 记录 ($queryRaw 绕过租户拦截器)
  │                  └── 有记录 → 使用 DB 配置 (source: "db")
  └── 无 DB 记录时 → loadFromEnv() 回退到 .env 环境变量 (source: "env")

启动时 (onModuleInit):
  1. loadConfig() → 加载配置 + rebuildClient()
  2. ensureBucket() → 检查/创建 S3 桶
  3. ensurePublicReadPolicy() → 设置匿名只读策略 (publicRead=true 时)

热加载:
  reload() → 重新 loadConfig() + rebuildClient()
```

**关键方法**:

| 方法 | 说明 |
|------|------|
| `uploadFile(file, prefix)` | 上传文件 (UUID 文件名, 返回 key+url) |
| `upload(key, body, contentType)` | 原始上传 |
| `delete(key)` | 删除对象 |
| `getPresignedUrl(key, expiresIn)` | 生成预签名 URL |
| `getObjectBuffer(key)` | 获取对象 Buffer |
| `buildUrl(key)` | 构建公开访问 URL |
| `headBucket()` | 健康检查 (桶可达性) |

---

## 4. 前端架构 (Next.js)

### 4.1 技术栈与构建

| 类别 | 技术 | 版本 |
|------|------|------|
| 框架 | Next.js (App Router) | ^16.2.6 |
| UI 库 | React | ^19.2.0 |
| 样式 | Tailwind CSS | ^4.1.0 |
| 组件库 | shadcn/ui (Base UI) | @base-ui/react ^1.5.0 |
| 状态管理 | Zustand + TanStack React Query | ^5.0.14 / ^5.80.0 |
| 表格 | TanStack React Table | ^8.21.0 |
| 图表 | Recharts | ^3.8.0 |
| HTTP | Axios | ^1.9.0 |
| 国际化 | i18next + react-i18next | ^26.3.0 / ^17.0.8 |
| 图标 | Lucide React | ^1.17.0 |
| 动画 | Motion (Framer Motion) | ^12.12.0 |
| 终端 | xterm.js | ^5.3.0 |
| 流程图 | @xyflow/react | ^12.10.2 |
| AI | ai (Vercel AI SDK) | ^6.0.193 |
| Markdown | react-markdown + rehype-raw + remark-gfm | — |
| 代码高亮 | shiki | ^4.1.0 |
| 加密 | jsencrypt | ^3.5.4 |
| 滑块验证 | rc-slider-captcha | ^1.9.0 |

### 4.2 路由体系

```
src/app/
├── layout.tsx                    # 根布局
├── page.tsx                      # 首页 (重定向)
│
├── (auth)/                       # 公开页面 (无需认证)
│   ├── layout.tsx                # 公开布局 (PublicLayout)
│   ├── sign-in/page.tsx          # 登录
│   ├── sign-up/page.tsx          # 注册
│   └── forgot-password/page.tsx  # 忘记密码
│
├── (authenticated)/              # 认证页面 (需登录 + 路由守卫)
│   ├── layout.tsx                # 认证布局 + 路由守卫 (AuthLayoutShell)
│   ├── dashboard/                # 仪表盘
│   │   ├── overview/page.tsx     # 总览
│   │   ├── analytics/page.tsx    # 分析
│   │   └── components/           # 仪表盘组件
│   ├── system/                   # 系统管理
│   │   ├── user/                 # 用户管理
│   │   ├── role/                 # 角色管理
│   │   ├── menu/                 # 菜单管理
│   │   ├── dict/                 # 字典管理
│   │   ├── config/               # 系统配置 (15个分组表单)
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
│   │   ├── server/               # 服务器监控 + Redis缓存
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

**路由规范**: 禁止使用 Catch-all 动态加载 (`[...slug]`) 与组件字典映射，所有路由为物理页面。

### 4.3 认证与路由守卫

**`(authenticated)/layout.tsx`** (`AuthLayoutShell`) 实现了完整的认证与动态控权路由守卫：

```
1. 客户端水合 (useEffect)
   ├── 从 localStorage 读取 user/token/menus/permissions/roles
   └── 恢复到 Zustand auth-store

2. 认证检查
   └── 未登录 → 重定向到 /sign-in?redirect={pathname}

3. 菜单加载 (loadAuthInfo, 仅首次)
   ├── GET /api/auth/info
   ├── 更新 auth-store (user, menus, permissions, roles)
   └── infoLoadedGlobal 全局标记防止重复加载

4. 路径匹配 (useMemo)
   ├── collectPaths() 递归扁平化菜单树为 allowedPaths Set
   └── isSuperAdmin (role===100) → 放行所有路径

5. 权限判断
   ├── isAllowed = isSuperAdmin || allowedPaths.has(pathname)
   └── !isAllowed → 原地显示 403 页面

6. 渲染
   └── <AuthenticatedLayout>{children}</AuthenticatedLayout>
```

### 4.4 API 层

#### 分层架构

```
业务组件
   │
   ▼
src/api/*.ts ──────────► 按后端 Controller 模块拆分的业务 API (20个文件)
   │                        (auth.ts, user.ts, role.ts, menu.ts, chat.ts, ...)
   ▼
src/lib/api.ts ────────► 纯 re-export 门面 (严禁书写业务 API 逻辑)
   │
   ▼
src/lib/api-client.ts ─► Axios 实例 + 拦截器 + 请求去重 + Token/TenantId 注入
```

#### `api-client.ts` 核心功能

| 功能 | 说明 |
|------|------|
| **请求拦截器** | 自动注入 `Authorization: Bearer <token>` (从 localStorage) 和 `X-Tenant-Id` 头 |
| **响应拦截器** | 自动处理 401 (清除 Token + 重置 auth-store) 和业务错误 (toast 提示) |
| **请求去重** | GET 请求相同 URL + 参数自动合并为一次 (Map<key, Promise>)，可通过 `disableDuplicate: true` 跳过 |
| **`unwrap<T>()`** | 统一解包后端业务信封 `{ success, data, message }`，业务层只拿裸数据；非信封响应原样返回 |
| **可配置** | `skipBusinessError` / `skipErrorHandler` / `disableDuplicate` (扩展 AxiosRequestConfig) |

#### 前端加密

`encryptPassword()` (`src/lib/crypto.ts`):
- 异步获取后端加密配置 (`cryptoApi.config()`)
- 动态 `await import("jsencrypt")` 避免 SSR `window is not defined` 报错
- 公钥格式化为 PEM (`-----BEGIN PUBLIC KEY-----\n...`)
- 启用时 RSA 公钥加密密码，未启用时返回原密码

### 4.5 状态管理

**Zustand** — 全局状态 (`src/stores/`):

- `auth-store`: 认证状态
  - `auth.user` — 当前用户信息
  - `auth.token` — JWT Token
  - `auth.menus` — 菜单树 (MenuTreeNode[])
  - `auth.permissions` — 权限码列表
  - `auth.roles` — 角色码列表
  - `auth.setAuth()` / `auth.reset()`

**TanStack React Query** — 服务端状态:
- 用于数据获取、缓存和同步
- 配合 `unwrap<T>()` 解包后端响应

### 4.6 组件体系

```
src/components/
├── ui/                    # 基础 UI 组件 (shadcn/ui 体系, 60+ 组件)
│   ├── button.tsx, dialog.tsx, table.tsx, sidebar.tsx
│   ├── combobox.tsx, tree-select.tsx, icon-picker.tsx
│   ├── chart.tsx, markdown.tsx, loading-screen.tsx
│   └── ...
├── layout/                # 布局组件
│   ├── components/        # 布局子组件
│   │   ├── app-sidebar.tsx       # 应用侧边栏 (动态菜单渲染)
│   │   ├── app-header.tsx        # 应用头部
│   │   ├── authenticated-layout.tsx  # 认证后布局 (Sidebar+Header+Main)
│   │   ├── nav-group.tsx         # 导航分组
│   │   ├── nav-link-item.tsx     # 导航链接项
│   │   ├── header-logo.tsx       # Logo
│   │   ├── system-brand.tsx      # 系统品牌
│   │   ├── watermark-overlay.tsx # 水印覆盖层
│   │   └── ...
│   ├── config/            # 布局配置 (top-nav.config.ts)
│   └── lib/               # 布局工具 (sidebar-view-registry, url-utils)
├── data-table/            # 数据表格通用组件
│   ├── toolbar.tsx               # 工具栏 (搜索/筛选/列显隐)
│   ├── faceted-filter.tsx        # 分面筛选器
│   ├── column-header.tsx         # 排序列头
│   ├── bulk-actions.tsx          # 批量操作
│   ├── mobile-card-list.tsx      # 移动端卡片列表
│   └── ...
├── shared/                # 跨模块共享业务组件
│   ├── permission-button.tsx     # 权限按钮 (无权限时隐藏/禁用)
│   ├── emoji-picker.tsx          # Emoji 选择器
│   ├── file-preview-dialog.tsx   # 文件预览对话框
│   └── timeline.tsx              # 时间线
├── ai-elements/           # AI 交互元素组件集 (30+ 组件)
│   ├── prompt-input.tsx, message.tsx, reasoning.tsx
│   ├── code-block.tsx, artifact.tsx, canvas.tsx
│   └── ...
└── [根级通用组件]          # 30+ 通用组件
    ├── command-menu.tsx          # 命令面板 (Cmd+K)
    ├── confirm-dialog.tsx        # 确认对话框
    ├── config-drawer.tsx         # 配置抽屉
    ├── date-picker.tsx           # 日期选择器
    ├── datetime-picker.tsx       # 日期时间选择器
    ├── json-editor.tsx           # JSON 编辑器
    ├── language-switcher.tsx     # 语言切换器
    ├── notification-popover.tsx  # 通知弹窗
    ├── password-input.tsx        # 密码输入框 (含显示/隐藏)
    ├── theme-toggle.tsx          # 主题切换
    ├── multi-select.tsx          # 多选组件
    ├── tag-input.tsx             # 标签输入
    ├── status-badge.tsx          # 状态徽章
    └── ...
```

**Feature 组件** (`src/features/`):

| 目录 | 说明 |
|------|------|
| `auth/` | 登录表单、注册表单、忘记密码表单、滑块验证码 |
| `chat/` | 聊天 hooks (use-active-chat-key, use-chat-presets)、链接工具 |
| `log/` | 登录日志/操作日志的搜索和表格组件 |
| `monitor/` | 定时任务/在线用户/服务器监控的组件 |
| `errors/` | 401/403/404 错误页面组件 |

**Context Providers** (`src/context/`):

| Provider | 说明 |
|----------|------|
| `ThemeProvider` | 主题 (next-themes) |
| `ThemeCustomizationProvider` | 主题自定义 |
| `LayoutProvider` | 布局状态 |
| `DirectionProvider` | 文字方向 (LTR/RTL) |
| `SearchProvider` | 搜索功能 |
| `FontProvider` | 字体加载 |

### 4.7 国际化 (i18n)

**配置**:
- 库: `i18next` + `react-i18next` + `i18next-browser-languagedetector`
- 语言: `zh` (中文) + `en` (英文)
- 翻译文件: `src/i18n/locales/`
- 语言检测: 优先从 `localStorage` 读取
- 扫描配置: `i18next-scanner.config.cjs`

**Key 规范**: 必须使用英文点路径 (如 `t("system.chat.settings")`)，禁止使用中文作为 Key。

**同步命令**:
```bash
pnpm --filter @repo/web i18n:sync    # 项目根目录
pnpm i18n:sync                         # apps/web 目录
```

该命令自动执行: `i18n:extract` (i18next-scanner 扫描提取) → `i18n:translate` (auto-translate.cjs 自动翻译)

**红线**: 严禁在任何文本中使用 Emoji 表情图标，必须使用 `lucide-react` SVG 图标替代。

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
| `SysUser` | 用户信息 (含 roles, roleIds) |
| `SysRole` | 角色信息 (含 menuIds) |
| `SysMenu` | 菜单信息 (含 children 递归) |
| `SysDept` | 部门信息 (含 children 递归) |
| `SysPost` | 岗位信息 (含 children 递归) |
| `SysDictType` / `SysDictData` | 字典类型/数据 |
| `SysConfigGroup` | 系统配置分组 |
| `SysTenant` | 租户信息 |
| `SysFileConfig` / `SysFileGroup` / `SysFile` | 文件相关 |
| `SysNotice` / `SysUserNotice` | 通知相关 (注意: 共享类型字段 `read` 对应 Prisma `isRead`) |
| `ConfigValue` | 配置值递归 JSON 类型 (string/number/boolean/null/array/object) |

**工具函数** (`packages/shared/src/utils/index.ts`):

| 函数 | 说明 |
|------|------|
| `sleep(ms)` | Promise 延时 |
| `classNames(...classes)` | 条件类名拼接 (过滤 falsy 值) |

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
   │ (tenantId)                                          │ (tenantId)
   ▼                                                    ▼
SysUser ──► SysUserRole ◄──► SysRole ──► SysRoleMenu ◄──► SysMenu
   │                            │                              │
   ├── SysUserPost ◄──► SysPost │                              │
   │                            ▼                              │
   └── SysDept ◄──── SysRoleDept                    (树形自引用)
        (树形自引用)

SysNotice ──► SysUserNotice (无tenantId, 需级联校验)
     └── SysNoticeSendLog

SysChatGroup ──► SysChatGroupMember ──► SysChatGroupMessage
SysChatMessage (私聊)
SysUserBlacklist

SysFileConfig (master=1 为活跃配置)
SysFileGroup ──► SysFile

SysJob ──► SysJobLog
SysServer (SSH服务器配置)
```

### 关键字段约定

| 字段 | 类型 | 说明 |
|------|------|------|
| `deleted` | `Int @default(0)` | 逻辑删除标记 (0-未删除, 1-已删除) |
| `tenantId` | `Int?` | 租户 ID (可空，部分模型无此字段) |
| `createBy` | `Int?` | 创建人 (数值型用户 ID，SysFile系列为String) |
| `updateBy` | `Int?` | 更新人 (数值型用户 ID，SysFile系列为String) |
| `status` | `Int @default(1)` | 状态 (0-禁用, 1-正常, 其他视模型而定) |
| `createdAt` | `DateTime @default(now())` | 创建时间 |
| `updatedAt` | `DateTime @updatedAt` | 更新时间 |

### 特殊模型说明

| 模型 | 特殊点 |
|------|--------|
| `SysDictData` | 无 tenantId 列，需通过 dictType 关联 SysDictType 实现租户隔离 |
| `SysUserNotice` | 无 tenantId 列，需通过 userId + notice 关联实现隔离 |
| `SysMenu` | 无 tenantId 列，全局共享目录，树形自引用 |
| `SysFile/SysFileGroup/SysFileConfig` | createBy/updateBy 为 String 类型 |
| `SysNotice` | 无 updateBy 列 |
| `SysServer` | 无 tenantId 列，全局资源 |
| `SysOperLog.costTime` / `SysFile.fileSize` | BigInt 类型 (自动 Number() 序列化) |

---

## 7. 依赖关系图

### 后端模块依赖

```
AppModule
├── NestConfigModule (全局) ── 环境变量
├── BullModule (全局) ──────── Redis 连接 (host/port/password)
├── ScheduleModule (全局)
│
├── PrismaModule ────────────── PostgreSQL (PrismaPg adapter)
├── RedisModule ─────────────── Redis (ioredis)
├── StorageModule ───────────── S3 兼容存储 (@aws-sdk/client-s3)
│
├── AuthModule
│   ├── imports: EmailModule, SmsModule, SysMenuModule, PassportModule, JwtModule
│   │   (PrismaModule/RedisModule 为全局模块，无需显式导入)
│   └── exports: AuthService, JwtModule, CryptoService
│
├── SysUserModule ──────── AuthModule (依赖 AuthService)
├── SysRoleModule
├── SysMenuModule
├── SysTenantModule
├── SysFileModule ──────── StorageModule
├── SysNoticeModule
├── DeptModule
├── PostModule
├── DictModule
├── ConfigModule (sys/config) ── RedisModule
├── EmailModule ────────── BullMQ (sys_email queue)
├── SmsModule ──────────── BullMQ (sys_sms queue)
├── PushModule
├── PaymentModule
├── WechatModule
├── LogModule
├── JobModule ──────────── BullMQ (sys_job queue)
├── MonitorModule ──────── ssh2 (SshGateway)
├── DashboardModule
└── ChatModule ─────────── JwtModule (ChatGateway)
```

### 前端数据流

```
用户交互
   │
   ▼
Page (app/ 路由, 物理页面)
   │
   ▼
Feature 组件 (features/) 或 页面内联组件
   │
   ├──► Zustand Store (全局状态: auth, theme, layout)
   │
   ├──► TanStack Query (服务端状态缓存)
   │
   ▼
API 函数 (api/*.ts, 按模块拆分)
   │
   ▼
api-client.ts (Axios 实例)
   ├── 请求拦截器: 注入 Token + TenantId
   ├── 响应拦截器: 401处理 + 业务错误toast
   ├── 请求去重: GET 请求自动合并
   └── unwrap<T>(): 解包业务信封
   │
   ▼
NestJS 后端 (/api/*)
   ├── JwtAuthGuard → JwtStrategy → AuthUser
   ├── PermissionsGuard → 权限码校验
   ├── RequestContextInterceptor → AsyncLocalStorage
   ├── PrismaService → 租户隔离 + 逻辑删除 + DataScope + 审计
   └── TransformInterceptor → { success, data, message }
```

### 前端组件依赖

```
Page
 ├── components/layout/ (布局: Sidebar + Header + Main)
 ├── components/ui/ (基础组件: Button, Dialog, Table, ...)
 ├── components/data-table/ (表格通用: Toolbar, Filter, Pagination)
 ├── components/shared/ (业务共享: PermissionButton, EmojiPicker)
 └── features/ (功能域: auth, chat, log, monitor)

Context Providers (嵌套包裹):
 ThemeProvider → ThemeCustomizationProvider → LayoutProvider
 → DirectionProvider → SearchProvider → FontProvider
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

> **注意**: `CORS_ORIGIN` 和 `PORT` 虽在代码中使用但未列入 `.env.example`，部署时需手动添加。

### S3 存储配置 (可选，也可通过 SysFileConfig 表配置)

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `S3_ENDPOINT` | S3 兼容端点 | — |
| `S3_REGION` | 区域 | `us-east-1` |
| `S3_ACCESS_KEY` | 访问密钥 | — |
| `S3_SECRET_KEY` | 秘密密钥 | — |
| `S3_BUCKET` | 桶名 | `nextjs-admin` |
| `S3_PUBLIC_URL` | 公开访问 URL | — |
| `S3_PUBLIC_READ` | 启用匿名只读策略 | `true` |

### 运行端口

| 服务 | 端口 | URL |
|------|------|-----|
| 前端 (Next.js) | 3000 | `http://localhost:3000` |
| 后端 (NestJS) | 4000 | `http://localhost:4000` |
| Swagger 文档 | 4000 | `http://localhost:4000/api/docs` |
| 健康检查 | 4000 | `http://localhost:4000/health` |

---

## 9. 开发指南

### 快速启动

```bash
# 1. 安装依赖 (根目录, 必须使用 pnpm)
pnpm install

# 2. 配置环境变量
cp apps/api/.env.example apps/api/.env
# 编辑 .env 填入真实配置 (JWT_SECRET, DATABASE_URL, Redis 等)

# 3. 初始化数据库
pnpm --filter @repo/api prisma:migrate
pnpm --filter @repo/api prisma:seed

# 4. 启动后端
pnpm --filter @repo/api dev

# 5. 启动前端
pnpm --filter @repo/web dev

# 或使用 Turborepo 同时启动
pnpm dev
```

### 常用命令

| 命令 | 说明 |
|------|------|
| `pnpm dev` | Turborepo 同时启动前后端 |
| `pnpm build` | Turborepo 构建所有 workspace |
| `pnpm --filter @repo/api dev` | 启动后端开发服务器 |
| `pnpm --filter @repo/web dev` | 启动前端开发服务器 |
| `pnpm --filter @repo/api prisma:migrate` | 运行数据库迁移 |
| `pnpm --filter @repo/api prisma:generate` | 生成 Prisma Client |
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
4. **Controller**: 使用 `@ApiTags` + `@ApiBearerAuth` + `@UseGuards(JwtAuthGuard, PermissionsGuard)` + `@RequirePermissions(...)`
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
- **租户隔离**: 不可对 `SysDictData` / `SysUserNotice` 注入 `tenantId`，需级联校验
- **逻辑删除**: 不可在 Service 中手动追加 `deleted: 0`，由 Prisma 扩展自动处理
- **定时任务**: 必须使用 BullMQ，严禁 `SchedulerRegistry` 或 `setInterval`
- **i18n Key**: 必须使用英文点路径，禁止中文 Key
- **Emoji 红线**: 严禁在任何文本中使用 Emoji，使用 `lucide-react` SVG 图标替代
- **裸 SQL**: Prisma 拦截器对 `$queryRaw`/`$executeRaw` 无法注入租户隔离，必须手工注入 `tenantId`
- **非 Web 上下文**: BullMQ 消费者/定时任务中必须用 `RequestContext.run()` 包装数据库操作
