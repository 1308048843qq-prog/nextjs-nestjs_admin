import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma";
import * as bcrypt from "bcryptjs";
import * as crypto from "node:crypto";
// 配置默认值「单一事实来源」：种子与运行时共用，二者永不漂移。
import { CONFIG_GROUPS } from "../src/sys/config/config.defaults";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  console.log("Seeding database...");

  // 1. Create Roles
  const superAdminRole = await prisma.sysRole.upsert({
    where: { code: "super_admin" },
    update: {
      name: "Super Admin",
      remark: "Has full system permissions",
    },
    create: {
      name: "Super Admin",
      code: "super_admin",
      remark: "Has full system permissions",
    },
  });

  await prisma.sysRole.upsert({
    where: { code: "admin" },
    update: {
      name: "Admin",
      remark: "Has partial system management permissions",
    },
    create: {
      name: "Admin",
      code: "admin",
      remark: "Has partial system management permissions",
    },
  });

  const userRole = await prisma.sysRole.upsert({
    where: { code: "user" },
    update: {
      name: "Regular User",
      remark: "Has basic read permissions",
    },
    create: {
      name: "Regular User",
      code: "user",
      remark: "Has basic read permissions",
    },
  });

  // 2. Create Departments
  const rootDept = await prisma.sysDept.upsert({
    where: { id: 1 },
    update: {
      deptName: "Mars Tech Group",
      leader: "Admin",
    },
    create: {
      id: 1,
      parentId: null,
      deptName: "Mars Tech Group",
      sort: 1,
      leader: "Admin",
      phone: "18888888888",
      email: "group@mars.com",
      status: 1,
    },
  });

  await prisma.sysDept.upsert({
    where: { id: 2 },
    update: {
      deptName: "R&D Department",
      leader: "R&D Lead",
    },
    create: {
      id: 2,
      parentId: 1,
      deptName: "R&D Department",
      sort: 1,
      leader: "R&D Lead",
      phone: "18888888889",
      email: "tech@mars.com",
      status: 1,
    },
  });

  // 3. Create Posts
  const managerPost = await prisma.sysPost.upsert({
    where: { postCode: "manager" },
    update: {
      postName: "General Manager",
      remark: "General manager post",
    },
    create: {
      postCode: "manager",
      postName: "General Manager",
      sort: 1,
      status: 1,
      remark: "General manager post",
    },
  });

  await prisma.sysPost.upsert({
    where: { postCode: "dev" },
    update: {
      postName: "Software Engineer",
      remark: "Development post",
    },
    create: {
      postCode: "dev",
      postName: "Software Engineer",
      sort: 2,
      status: 1,
      remark: "Development post",
    },
  });

  // 4. Create Admin User
  const hashedPassword = await bcrypt.hash("admin123", 10);
  const adminUser = await prisma.sysUser.upsert({
    where: { username: "admin" },
    update: {
      nickname: "Super Admin",
      phone: "18888888888",
      gender: 1,
      deptId: rootDept.id,
    },
    create: {
      username: "admin",
      password: hashedPassword,
      nickname: "Super Admin",
      email: "admin@example.com",
      phone: "18888888888",
      gender: 1,
      userType: "admin",
      status: 1,
      isQuit: 0,
      deptId: rootDept.id,
    },
  });

  // Assign super_admin role to admin user
  await prisma.sysUserRole.upsert({
    where: { userId_roleId: { userId: adminUser.id, roleId: superAdminRole.id } },
    update: {},
    create: { userId: adminUser.id, roleId: superAdminRole.id },
  });

  // Assign General Manager post to admin user
  await prisma.sysUserPost.upsert({
    where: { userId_postId: { userId: adminUser.id, postId: managerPost.id } },
    update: {},
    create: { userId: adminUser.id, postId: managerPost.id },
  });

  // 5. Generate RSA keypair for security settings
  let publicKeyPem = "";
  let privateKeyPem = "";
  try {
    const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
      modulusLength: 2048,
      publicKeyEncoding: {
        type: "spki",
        format: "pem",
      },
      privateKeyEncoding: {
        type: "pkcs8",
        format: "pem",
      },
    });
    const cleanPem = (pem: string) => pem
      .replace(/-----BEGIN[A-Z ]+-----/g, "")
      .replace(/-----END[A-Z ]+-----/g, "")
      .replace(/\r?\n/g, "")
      .trim();
    publicKeyPem = cleanPem(publicKey);
    privateKeyPem = cleanPem(privateKey);
  } catch (e: any) {
    console.error("Failed to generate RSA key pair:", e.message);
  }

  // 5. Create Config Groups —— 14 组，默认值取自运行时单一事实来源 config.defaults.ts。
  // 注意：update 仅同步分组元数据（名称/图标/排序/备注），不覆盖 configValues，
  // 以免重跑种子抹掉管理员的线上改动，或重新生成 RSA 密钥导致已加密会话失效。
  // 缺失的新键由运行时 deepMerge(defaults, raw) 在读取时自动补齐。
  for (const g of CONFIG_GROUPS) {
    // 安全组在「创建」时注入种子期生成的 RSA 密钥对（默认值里是空串占位）。
    const initialValues =
      g.groupCode === "security"
        ? {
            ...g.defaults,
            encryptPublicKey: publicKeyPem,
            encryptPrivateKey: privateKeyPem,
          }
        : g.defaults;
    await prisma.sysConfigGroup.upsert({
      where: { groupCode: g.groupCode },
      update: {
        groupName: g.groupName,
        groupIcon: g.groupIcon,
        sort: g.sort,
        remark: g.remark,
      },
      create: {
        groupCode: g.groupCode,
        groupName: g.groupName,
        groupIcon: g.groupIcon,
        sort: g.sort,
        remark: g.remark,
        configValues: JSON.stringify(initialValues),
      },
    });
  }

  // 6. Create Dicts
  const dictTypes = [
    { dictName: "User Gender", dictType: "sys_user_sex" },
    { dictName: "System Status", dictType: "sys_status" },
    { dictName: "Project Type", dictType: "project_type" },
    { dictName: "Project Priority", dictType: "project_priority" },
    { dictName: "Project Status", dictType: "project_status" },
    { dictName: "Task Status", dictType: "task_status" },
    { dictName: "Project Member Role", dictType: "project_member_role" },
  ];

  // 类型编码 → id 映射，供字典数据按代理外键关联
  const dictTypeIds: Record<string, number> = {};
  for (const dt of dictTypes) {
    const record = await prisma.sysDictType.upsert({
      where: { dictType: dt.dictType },
      update: {
        dictName: dt.dictName,
      },
      create: {
        dictName: dt.dictName,
        dictType: dt.dictType,
        status: 1,
      },
    });
    dictTypeIds[dt.dictType] = record.id;
  }

  const dictDatas = [
    { sort: 1, dictLabel: "Male", dictValue: "1", dictType: "sys_user_sex" },
    { sort: 2, dictLabel: "Female", dictValue: "2", dictType: "sys_user_sex" },
    { sort: 3, dictLabel: "Unknown", dictValue: "0", dictType: "sys_user_sex" },
    { sort: 1, dictLabel: "Active", dictValue: "1", dictType: "sys_status" },
    { sort: 2, dictLabel: "Disabled", dictValue: "0", dictType: "sys_status" },
    // 项目类型
    { sort: 1, dictLabel: "Delivery", dictValue: "delivery", dictType: "project_type" },
    { sort: 2, dictLabel: "Internal", dictValue: "internal", dictType: "project_type" },
    { sort: 3, dictLabel: "R&D", dictValue: "rd", dictType: "project_type" },
    { sort: 4, dictLabel: "Maintenance", dictValue: "maintenance", dictType: "project_type" },
    // 项目优先级
    { sort: 1, dictLabel: "Low", dictValue: "1", dictType: "project_priority" },
    { sort: 2, dictLabel: "Medium", dictValue: "2", dictType: "project_priority" },
    { sort: 3, dictLabel: "High", dictValue: "3", dictType: "project_priority" },
    { sort: 4, dictLabel: "Urgent", dictValue: "4", dictType: "project_priority" },
    // 项目状态
    { sort: 1, dictLabel: "Draft", dictValue: "0", dictType: "project_status" },
    { sort: 2, dictLabel: "Running", dictValue: "1", dictType: "project_status" },
    { sort: 3, dictLabel: "Completed", dictValue: "2", dictType: "project_status" },
    { sort: 4, dictLabel: "Closed", dictValue: "3", dictType: "project_status" },
    // 任务状态
    { sort: 1, dictLabel: "Pending", dictValue: "0", dictType: "task_status" },
    { sort: 2, dictLabel: "Doing", dictValue: "1", dictType: "task_status" },
    { sort: 3, dictLabel: "Done", dictValue: "2", dictType: "task_status" },
    { sort: 4, dictLabel: "Closed", dictValue: "3", dictType: "task_status" },
    // 项目成员角色
    { sort: 1, dictLabel: "Owner", dictValue: "1", dictType: "project_member_role" },
    { sort: 2, dictLabel: "Member", dictValue: "2", dictType: "project_member_role" },
    { sort: 3, dictLabel: "Observer", dictValue: "3", dictType: "project_member_role" },
  ];

  for (const dd of dictDatas) {
    const dictTypeId = dictTypeIds[dd.dictType];
    const existing = await prisma.sysDictData.findFirst({
      where: { dictTypeId, dictValue: dd.dictValue },
    });
    if (existing) {
      await prisma.sysDictData.update({
        where: { id: existing.id },
        data: {
          sort: dd.sort,
          dictLabel: dd.dictLabel,
        },
      });
    } else {
      await prisma.sysDictData.create({
        data: {
          sort: dd.sort,
          dictLabel: dd.dictLabel,
          dictValue: dd.dictValue,
          dictTypeId,
          dictType: dd.dictType,
          status: 1,
        },
      });
    }
  }

  // 6.5 Clean old menus and roles relations
  console.log("Cleaning old menus...");
  await prisma.sysRoleMenu.deleteMany({});
  await prisma.sysMenu.deleteMany({});

  // 7. Create Dynamic Menus (aligned with mars-admin menu grouping)
  // i18n: type=1/2 使用 menuTitles.* key，type=3 使用 permissions.* key
  // 分组：Dashboard → 系统管理 → 组织管理 → 系统日志 → 系统监控 → 文件管理 → 消息中心
  const menuData = [
    // ── Dashboard ──────────────────────────────────────────────
    { id: 1, parentId: null, name: "Dashboard", title: "menuTitles.dashboard", type: 1, path: "/dashboard", icon: "LayoutDashboard", sort: 1 },

    // ── 系统管理 ────────────────────────────────────────────────
    { id: 19, parentId: null, name: "SysManage", title: "menuTitles.system", type: 1, icon: "Shield", sort: 2 },
    { id: 22, parentId: 19, name: "UserManage", title: "menuTitles.user", type: 2, path: "/system/user", component: "system/user", icon: "Users", permission: "sys:user:list", sort: 1 },
    { id: 21, parentId: 19, name: "RoleManage", title: "menuTitles.role", type: 2, path: "/system/role", component: "system/role", icon: "UserCheck", permission: "sys:role:list", sort: 2 },
    { id: 20, parentId: 19, name: "MenuManage", title: "menuTitles.menu", type: 2, path: "/system/menu", component: "system/menu", icon: "Menu", permission: "sys:menu:list", sort: 3 },
    { id: 23, parentId: 19, name: "DictManage", title: "menuTitles.dict", type: 2, path: "/system/dict", component: "system/dict", icon: "BookOpen", permission: "sys:dict:list", sort: 4 },
    { id: 24, parentId: 19, name: "ConfigManage", title: "menuTitles.config", type: 2, path: "/system/config", component: "system/config", icon: "Settings", permission: "sys:config:list", sort: 5 },
    { id: 25, parentId: 19, name: "TenantManage", title: "menuTitles.tenant", type: 2, path: "/system/tenant", component: "system/tenant", icon: "Building", permission: "sys:tenant:list", sort: 6 },

    // ── 组织管理 ────────────────────────────────────────────────
    { id: 29, parentId: null, name: "OrgManage", title: "menuTitles.org", type: 1, icon: "Building2", sort: 3 },
    { id: 41, parentId: 29, name: "DeptManage", title: "menuTitles.dept", type: 2, path: "/org/dept", component: "org/dept", icon: "Network", permission: "sys:dept:list", sort: 1 },
    { id: 42, parentId: 29, name: "PostManage", title: "menuTitles.post", type: 2, path: "/org/post", component: "org/post", icon: "Briefcase", permission: "sys:post:list", sort: 2 },

    // ── 系统日志 ────────────────────────────────────────────────
    { id: 30, parentId: null, name: "LogManage", title: "menuTitles.log", type: 1, icon: "FileText", sort: 4 },
    { id: 51, parentId: 30, name: "LoginLog", title: "menuTitles.loginLog", type: 2, path: "/log/loginlog", component: "log/loginlog", icon: "LogIn", permission: "monitor:loginlog:list", sort: 1 },
    { id: 52, parentId: 30, name: "OperLog", title: "menuTitles.operLog", type: 2, path: "/log/operlog", component: "log/operlog", icon: "FileCode", permission: "monitor:operlog:list", sort: 2 },

    // ── 系统监控 ────────────────────────────────────────────────
    { id: 50, parentId: null, name: "MonitorManage", title: "menuTitles.monitor", type: 1, icon: "Activity", sort: 5 },
    { id: 53, parentId: 50, name: "JobManage", title: "menuTitles.job", type: 2, path: "/monitor/job", component: "monitor/job", icon: "Clock", permission: "monitor:job:list", sort: 1 },
    { id: 54, parentId: 50, name: "OnlineUser", title: "menuTitles.online", type: 2, path: "/monitor/online", component: "monitor/online", icon: "Wifi", permission: "monitor:online:list", sort: 2 },
    { id: 55, parentId: 50, name: "ServerMonitor", title: "menuTitles.server", type: 2, path: "/monitor/server", component: "monitor/server", icon: "Cpu", permission: "monitor:server:list", sort: 3 },
    { id: 56, parentId: 50, name: "AccessLog", title: "menuTitles.accessLog", type: 2, path: "/monitor/access-log", component: "monitor/access-log", icon: "BarChart3", permission: "monitor:accessLog:list", sort: 4 },

    // ── 文件管理 ────────────────────────────────────────────────
    { id: 126, parentId: null, name: "FileGroup", title: "menuTitles.fileMgmt", type: 1, icon: "FolderOpen", sort: 6 },
    { id: 127, parentId: 126, name: "FileList", title: "menuTitles.file", type: 2, path: "/system/file", component: "system/file", icon: "FileText", permission: "sys:file:list", sort: 1 },
    { id: 130, parentId: 126, name: "FileConfig", title: "menuTitles.fileConfig", type: 2, path: "/system/file-config", component: "system/file-config", icon: "HardDrive", permission: "sys:fileConfig:list", sort: 2 },

    // ── 消息中心 ────────────────────────────────────────────────
    { id: 134, parentId: null, name: "MessageCenter", title: "menuTitles.message", type: 1, icon: "Bell", sort: 7 },
    { id: 135, parentId: 134, name: "NoticeManage", title: "menuTitles.notice", type: 2, path: "/system/notice", component: "system/notice", icon: "Mail", permission: "sys:notice:list", sort: 1 },
    { id: 139, parentId: 134, name: "ChatManage", title: "menuTitles.chat", type: 2, path: "/system/chat", component: "system/chat", icon: "MessageSquare", permission: "sys:chat:list", sort: 2 },

    // ── 按钮级权限 (type=3) ── i18n: permissions.* key ──
    // 用户管理
    { id: 106, parentId: 22, name: "UserAdd", title: "permissions.add", type: 3, permission: "sys:user:add" },
    { id: 107, parentId: 22, name: "UserEdit", title: "permissions.edit", type: 3, permission: "sys:user:edit" },
    { id: 108, parentId: 22, name: "UserDelete", title: "permissions.delete", type: 3, permission: "sys:user:delete" },
    { id: 155, parentId: 22, name: "UserImport", title: "permissions.import", type: 3, permission: "sys:user:import" },
    { id: 156, parentId: 22, name: "UserExport", title: "permissions.export", type: 3, permission: "sys:user:export" },

    // 角色管理
    { id: 103, parentId: 21, name: "RoleAdd", title: "permissions.add", type: 3, permission: "sys:role:add" },
    { id: 104, parentId: 21, name: "RoleEdit", title: "permissions.edit", type: 3, permission: "sys:role:edit" },
    { id: 105, parentId: 21, name: "RoleDelete", title: "permissions.delete", type: 3, permission: "sys:role:delete" },

    // 菜单管理
    { id: 100, parentId: 20, name: "MenuAdd", title: "permissions.add", type: 3, permission: "sys:menu:add" },
    { id: 101, parentId: 20, name: "MenuEdit", title: "permissions.edit", type: 3, permission: "sys:menu:edit" },
    { id: 102, parentId: 20, name: "MenuDelete", title: "permissions.delete", type: 3, permission: "sys:menu:delete" },

    // 部门管理
    { id: 109, parentId: 41, name: "DeptAdd", title: "permissions.add", type: 3, permission: "sys:dept:add" },
    { id: 110, parentId: 41, name: "DeptEdit", title: "permissions.edit", type: 3, permission: "sys:dept:edit" },
    { id: 111, parentId: 41, name: "DeptDelete", title: "permissions.delete", type: 3, permission: "sys:dept:delete" },

    // 岗位管理
    { id: 112, parentId: 42, name: "PostAdd", title: "permissions.add", type: 3, permission: "sys:post:add" },
    { id: 113, parentId: 42, name: "PostEdit", title: "permissions.edit", type: 3, permission: "sys:post:edit" },
    { id: 114, parentId: 42, name: "PostDelete", title: "permissions.delete", type: 3, permission: "sys:post:delete" },

    // 字典管理
    { id: 115, parentId: 23, name: "DictAdd", title: "permissions.add", type: 3, permission: "sys:dict:add" },
    { id: 116, parentId: 23, name: "DictEdit", title: "permissions.edit", type: 3, permission: "sys:dict:edit" },
    { id: 117, parentId: 23, name: "DictDelete", title: "permissions.delete", type: 3, permission: "sys:dict:delete" },

    // 系统配置
    { id: 118, parentId: 24, name: "ConfigEdit", title: "permissions.edit", type: 3, permission: "sys:config:edit" },
    { id: 170, parentId: 24, name: "ConfigRefresh", title: "permissions.refresh", type: 3, permission: "sys:config:refresh" },
    { id: 171, parentId: 24, name: "SecurityGenKey", title: "permissions.genKey", type: 3, permission: "sys:security:genkey" },
    { id: 172, parentId: 24, name: "EmailTest", title: "permissions.test", type: 3, permission: "sys:email:test" },
    { id: 173, parentId: 24, name: "SmsTest", title: "permissions.test", type: 3, permission: "sys:sms:test" },
    { id: 174, parentId: 24, name: "SmsLog", title: "permissions.viewLog", type: 3, permission: "sys:sms:log" },
    { id: 175, parentId: 24, name: "PushTest", title: "permissions.test", type: 3, permission: "sys:push:test" },
    { id: 176, parentId: 24, name: "PaymentTest", title: "permissions.test", type: 3, permission: "sys:payment:test" },
    { id: 177, parentId: 24, name: "WechatMenu", title: "permissions.menuPublish", type: 3, permission: "sys:wechat:menu" },

    // 租户管理
    { id: 162, parentId: 25, name: "TenantAdd", title: "permissions.add", type: 3, permission: "sys:tenant:add" },
    { id: 163, parentId: 25, name: "TenantEdit", title: "permissions.edit", type: 3, permission: "sys:tenant:edit" },
    { id: 164, parentId: 25, name: "TenantDelete", title: "permissions.delete", type: 3, permission: "sys:tenant:remove" },
    { id: 165, parentId: 25, name: "TenantQuery", title: "permissions.query", type: 3, permission: "sys:tenant:query" },

    // 文件管理
    { id: 140, parentId: 127, name: "FileAdd", title: "permissions.add", type: 3, permission: "sys:file:add" },
    { id: 141, parentId: 127, name: "FileDelete", title: "permissions.delete", type: 3, permission: "sys:file:remove" },

    // 存储配置
    { id: 142, parentId: 130, name: "FileConfigAdd", title: "permissions.add", type: 3, permission: "sys:fileConfig:add" },
    { id: 143, parentId: 130, name: "FileConfigEdit", title: "permissions.edit", type: 3, permission: "sys:fileConfig:edit" },
    { id: 144, parentId: 130, name: "FileConfigDelete", title: "permissions.delete", type: 3, permission: "sys:fileConfig:remove" },
    { id: 145, parentId: 130, name: "FileConfigQuery", title: "permissions.query", type: 3, permission: "sys:fileConfig:query" },

    // 通知公告
    { id: 150, parentId: 135, name: "NoticeAdd", title: "permissions.add", type: 3, permission: "sys:notice:add" },
    { id: 151, parentId: 135, name: "NoticeEdit", title: "permissions.edit", type: 3, permission: "sys:notice:edit" },
    { id: 152, parentId: 135, name: "NoticeDelete", title: "permissions.delete", type: 3, permission: "sys:notice:remove" },
    { id: 153, parentId: 135, name: "NoticePublish", title: "permissions.publish", type: 3, permission: "sys:notice:publish" },
    { id: 154, parentId: 135, name: "NoticeQuery", title: "permissions.query", type: 3, permission: "sys:notice:query" },

    // 登录日志
    { id: 121, parentId: 51, name: "LoginLogDelete", title: "permissions.delete", type: 3, permission: "monitor:loginlog:delete" },

    // 操作日志
    { id: 122, parentId: 52, name: "OperLogDelete", title: "permissions.delete", type: 3, permission: "monitor:operlog:delete" },

    // 定时任务
    { id: 123, parentId: 53, name: "JobAdd", title: "permissions.add", type: 3, permission: "monitor:job:add" },
    { id: 124, parentId: 53, name: "JobEdit", title: "permissions.edit", type: 3, permission: "monitor:job:edit" },
    { id: 125, parentId: 53, name: "JobDelete", title: "permissions.delete", type: 3, permission: "monitor:job:delete" },
    { id: 160, parentId: 53, name: "JobRun", title: "permissions.run", type: 3, permission: "monitor:job:run" },

    // 在线用户
    { id: 161, parentId: 54, name: "OnlineForceLogout", title: "permissions.forceLogout", type: 3, permission: "monitor:online:forceLogout" },

    // ── 项目管理 ────────────────────────────────────────────────
    { id: 200, parentId: null, name: "ProjectManage", title: "menuTitles.project", type: 1, icon: "FolderKanban", sort: 8 },
    // 二级目录（分组），把扁平页面包成三级菜单：核心 / 管控 / 经营 / 分析
    { id: 600, parentId: 200, name: "ProjectCoreGroup", title: "menuTitles.projectCore", type: 1, icon: "Rocket", sort: 1 },
    { id: 601, parentId: 200, name: "ProjectControlGroup", title: "menuTitles.projectControl", type: 1, icon: "ShieldCheck", sort: 2 },
    { id: 602, parentId: 200, name: "ProjectOperationGroup", title: "menuTitles.projectOperation", type: 1, icon: "Wallet", sort: 3 },
    { id: 603, parentId: 200, name: "ProjectAnalysisGroup", title: "menuTitles.projectAnalysis", type: 1, icon: "ChartPie", sort: 4 },

    { id: 201, parentId: 600, name: "MyTasks", title: "menuTitles.myTasks", type: 2, path: "/project/my-tasks", component: "project/my-tasks", icon: "ListChecks", permission: "project:task:list", sort: 1 },
    { id: 202, parentId: 600, name: "ProjectList", title: "menuTitles.projectList", type: 2, path: "/project/list", component: "project/list", icon: "FolderKanban", permission: "project:project:list", sort: 2 },
    // 项目分组（树/分类）管理页
    { id: 611, parentId: 600, name: "ProjectGroupManage", title: "menuTitles.projectGroup", type: 2, path: "/project/group", component: "project/group", icon: "FolderTree", permission: "project:group:list", sort: 5 },
    // 甘特图（任务组分组线 / 任务线 / 里程碑点）
    { id: 610, parentId: 600, name: "ProjectGantt", title: "menuTitles.projectGantt", type: 2, path: "/project/gantt", component: "project/gantt", icon: "GanttChartSquare", permission: "project:task:list", sort: 6 },
    // 项目详情页：物理路由 + 隐藏菜单(visible=0)，经 ?id= 入参，避免 Catch-all
    { id: 203, parentId: 600, name: "ProjectDetail", title: "menuTitles.projectDetail", type: 2, path: "/project/detail", component: "project/detail", icon: "Info", permission: "project:project:query", sort: 9, visible: 0 },

    // 项目分组按钮级权限
    { id: 620, parentId: 611, name: "GroupList", title: "permissions.query", type: 3, permission: "project:group:list" },
    { id: 621, parentId: 611, name: "GroupAdd", title: "permissions.add", type: 3, permission: "project:group:add" },
    { id: 622, parentId: 611, name: "GroupEdit", title: "permissions.edit", type: 3, permission: "project:group:edit" },
    { id: 623, parentId: 611, name: "GroupDelete", title: "permissions.delete", type: 3, permission: "project:group:remove" },

    // 项目管理按钮级权限 (type=3)
    { id: 210, parentId: 202, name: "ProjectAdd", title: "permissions.add", type: 3, permission: "project:project:add" },
    { id: 211, parentId: 202, name: "ProjectEdit", title: "permissions.edit", type: 3, permission: "project:project:edit" },
    { id: 212, parentId: 202, name: "ProjectDelete", title: "permissions.delete", type: 3, permission: "project:project:remove" },
    { id: 213, parentId: 202, name: "ProjectQuery", title: "permissions.query", type: 3, permission: "project:project:query" },
    // 项目成员
    { id: 220, parentId: 203, name: "MemberList", title: "permissions.query", type: 3, permission: "project:member:list" },
    { id: 221, parentId: 203, name: "MemberAdd", title: "permissions.add", type: 3, permission: "project:member:add" },
    { id: 222, parentId: 203, name: "MemberEdit", title: "permissions.edit", type: 3, permission: "project:member:edit" },
    { id: 223, parentId: 203, name: "MemberDelete", title: "permissions.delete", type: 3, permission: "project:member:remove" },
    // 项目阶段
    { id: 230, parentId: 203, name: "StageList", title: "permissions.query", type: 3, permission: "project:stage:list" },
    { id: 231, parentId: 203, name: "StageAdd", title: "permissions.add", type: 3, permission: "project:stage:add" },
    { id: 232, parentId: 203, name: "StageEdit", title: "permissions.edit", type: 3, permission: "project:stage:edit" },
    { id: 233, parentId: 203, name: "StageDelete", title: "permissions.delete", type: 3, permission: "project:stage:remove" },
    // 项目任务
    { id: 240, parentId: 203, name: "TaskList", title: "permissions.query", type: 3, permission: "project:task:list" },
    { id: 241, parentId: 203, name: "TaskAdd", title: "permissions.add", type: 3, permission: "project:task:add" },
    { id: 242, parentId: 203, name: "TaskEdit", title: "permissions.edit", type: 3, permission: "project:task:edit" },
    { id: 243, parentId: 203, name: "TaskDelete", title: "permissions.delete", type: 3, permission: "project:task:remove" },

    // 二期（协同版）：任务看板页面
    { id: 204, parentId: 600, name: "ProjectKanban", title: "menuTitles.projectKanban", type: 2, path: "/project/kanban", component: "project/kanban", icon: "LayoutGrid", permission: "project:task:list", sort: 4 },

    // 二期（协同版）：任务评论按钮权限
    { id: 250, parentId: 203, name: "CommentList", title: "permissions.query", type: 3, permission: "project:comment:list" },
    { id: 251, parentId: 203, name: "CommentAdd", title: "permissions.add", type: 3, permission: "project:comment:add" },
    { id: 252, parentId: 203, name: "CommentEdit", title: "permissions.edit", type: 3, permission: "project:comment:edit" },
    { id: 253, parentId: 203, name: "CommentDelete", title: "permissions.delete", type: 3, permission: "project:comment:remove" },

    // 二期（协同版）：项目/任务附件按钮权限
    { id: 260, parentId: 203, name: "AttachmentList", title: "permissions.query", type: 3, permission: "project:attachment:list" },
    { id: 261, parentId: 203, name: "AttachmentAdd", title: "permissions.add", type: 3, permission: "project:attachment:add" },
    { id: 262, parentId: 203, name: "AttachmentDelete", title: "permissions.delete", type: 3, permission: "project:attachment:remove" },

    // 二期（协同版）：到期/延期提醒手动触发
    { id: 270, parentId: 203, name: "ReminderRun", title: "permissions.run", type: 3, permission: "project:reminder:run" },

    // ── 三期（管控版）菜单页面 ────────────────────────────────
    { id: 205, parentId: 601, name: "ProjectRiskList", title: "menuTitles.riskManagement", type: 2, path: "/project/risk", component: "project/risk", icon: "ShieldAlert", permission: "project:risk:list", sort: 1 },
    { id: 206, parentId: 601, name: "ProjectIssueList", title: "menuTitles.issueManagement", type: 2, path: "/project/issue", component: "project/issue", icon: "Bug", permission: "project:issue:list", sort: 2 },
    { id: 207, parentId: 601, name: "ProjectChangeList", title: "menuTitles.changeManagement", type: 2, path: "/project/change", component: "project/change", icon: "GitPullRequest", permission: "project:change:list", sort: 3 },
    { id: 208, parentId: 601, name: "ProjectApprovalList", title: "menuTitles.approvalManagement", type: 2, path: "/project/approval", component: "project/approval", icon: "ClipboardCheck", permission: "project:approval:list", sort: 4 },
    { id: 209, parentId: 601, name: "ProjectAcceptanceList", title: "menuTitles.acceptanceManagement", type: 2, path: "/project/acceptance", component: "project/acceptance", icon: "CheckCircle", permission: "project:acceptance:list", sort: 5 },

    // 三期（管控版）按钮级权限 — 风险
    { id: 280, parentId: 205, name: "RiskList", title: "permissions.query", type: 3, permission: "project:risk:list" },
    { id: 281, parentId: 205, name: "RiskAdd", title: "permissions.add", type: 3, permission: "project:risk:add" },
    { id: 282, parentId: 205, name: "RiskEdit", title: "permissions.edit", type: 3, permission: "project:risk:edit" },
    { id: 283, parentId: 205, name: "RiskDelete", title: "permissions.delete", type: 3, permission: "project:risk:remove" },
    // 三期（管控版）按钮级权限 — 问题
    { id: 290, parentId: 206, name: "IssueList", title: "permissions.query", type: 3, permission: "project:issue:list" },
    { id: 291, parentId: 206, name: "IssueAdd", title: "permissions.add", type: 3, permission: "project:issue:add" },
    { id: 292, parentId: 206, name: "IssueEdit", title: "permissions.edit", type: 3, permission: "project:issue:edit" },
    { id: 293, parentId: 206, name: "IssueDelete", title: "permissions.delete", type: 3, permission: "project:issue:remove" },
    // 三期（管控版）按钮级权限 — 变更
    { id: 300, parentId: 207, name: "ChangeList", title: "permissions.query", type: 3, permission: "project:change:list" },
    { id: 301, parentId: 207, name: "ChangeAdd", title: "permissions.add", type: 3, permission: "project:change:add" },
    { id: 302, parentId: 207, name: "ChangeEdit", title: "permissions.edit", type: 3, permission: "project:change:edit" },
    { id: 303, parentId: 207, name: "ChangeDelete", title: "permissions.delete", type: 3, permission: "project:change:remove" },
    // 三期（管控版）按钮级权限 — 审批
    { id: 310, parentId: 208, name: "ApprovalList", title: "permissions.query", type: 3, permission: "project:approval:list" },
    { id: 311, parentId: 208, name: "ApprovalDecide", title: "permissions.edit", type: 3, permission: "project:approval:decide" },
    // 三期（管控版）按钮级权限 — 验收
    { id: 320, parentId: 209, name: "AcceptanceList", title: "permissions.query", type: 3, permission: "project:acceptance:list" },
    { id: 321, parentId: 209, name: "AcceptanceAdd", title: "permissions.add", type: 3, permission: "project:acceptance:add" },
    { id: 322, parentId: 209, name: "AcceptanceEdit", title: "permissions.edit", type: 3, permission: "project:acceptance:edit" },
    { id: 323, parentId: 209, name: "AcceptanceDelete", title: "permissions.delete", type: 3, permission: "project:acceptance:remove" },

    // ── 四期（经营版）菜单页面 ────────────────────────────────
    { id: 215, parentId: 602, name: "ProjectTimelogList", title: "menuTitles.timelogManagement", type: 2, path: "/project/timelog", component: "project/timelog", icon: "Clock", permission: "project:timelog:list", sort: 1 },
    { id: 216, parentId: 602, name: "ProjectResourceList", title: "menuTitles.resourceManagement", type: 2, path: "/project/resource", component: "project/resource", icon: "Users", permission: "project:resource:list", sort: 2 },
    { id: 217, parentId: 602, name: "ProjectPersonnelLoad", title: "menuTitles.personnelLoad", type: 2, path: "/project/personnel-load", component: "project/personnel-load", icon: "Gauge", permission: "project:resource:list", sort: 3 },
    { id: 218, parentId: 602, name: "ProjectBudgetList", title: "menuTitles.budgetManagement", type: 2, path: "/project/budget", component: "project/budget", icon: "Wallet", permission: "project:budget:list", sort: 4 },
    { id: 219, parentId: 602, name: "ProjectCostList", title: "menuTitles.costManagement", type: 2, path: "/project/cost", component: "project/cost", icon: "DollarSign", permission: "project:cost:list", sort: 5 },

    // 四期（经营版）按钮级权限 — 工时
    { id: 330, parentId: 215, name: "TimelogList", title: "permissions.query", type: 3, permission: "project:timelog:list" },
    { id: 331, parentId: 215, name: "TimelogAdd", title: "permissions.add", type: 3, permission: "project:timelog:add" },
    { id: 332, parentId: 215, name: "TimelogEdit", title: "permissions.edit", type: 3, permission: "project:timelog:edit" },
    { id: 333, parentId: 215, name: "TimelogDelete", title: "permissions.delete", type: 3, permission: "project:timelog:remove" },
    // 四期（经营版）按钮级权限 — 资源
    { id: 340, parentId: 216, name: "ResourceList", title: "permissions.query", type: 3, permission: "project:resource:list" },
    { id: 341, parentId: 216, name: "ResourceAdd", title: "permissions.add", type: 3, permission: "project:resource:add" },
    { id: 342, parentId: 216, name: "ResourceEdit", title: "permissions.edit", type: 3, permission: "project:resource:edit" },
    { id: 343, parentId: 216, name: "ResourceDelete", title: "permissions.delete", type: 3, permission: "project:resource:remove" },
    // 四期（经营版）按钮级权限 — 预算
    { id: 350, parentId: 218, name: "BudgetList", title: "permissions.query", type: 3, permission: "project:budget:list" },
    { id: 351, parentId: 218, name: "BudgetAdd", title: "permissions.add", type: 3, permission: "project:budget:add" },
    { id: 352, parentId: 218, name: "BudgetEdit", title: "permissions.edit", type: 3, permission: "project:budget:edit" },
    { id: 353, parentId: 218, name: "BudgetDelete", title: "permissions.delete", type: 3, permission: "project:budget:remove" },
    // 四期（经营版）按钮级权限 — 成本
    { id: 360, parentId: 219, name: "CostList", title: "permissions.query", type: 3, permission: "project:cost:list" },
    { id: 361, parentId: 219, name: "CostAdd", title: "permissions.add", type: 3, permission: "project:cost:add" },
    { id: 362, parentId: 219, name: "CostEdit", title: "permissions.edit", type: 3, permission: "project:cost:edit" },
    { id: 363, parentId: 219, name: "CostDelete", title: "permissions.delete", type: 3, permission: "project:cost:remove" },

    // ── 五期（决策版 / 数据分析）菜单页面 ──────────────────────
    // 注意：ID 用 612/613，避免与项目成员按钮权限 220/221 冲突
    { id: 612, parentId: 603, name: "ProjectOverview", title: "menuTitles.projectOverview", type: 2, path: "/project/overview", component: "project/overview", icon: "ChartPie", permission: "project:analytics:view", sort: 1 },
    { id: 613, parentId: 603, name: "ProjectCockpit", title: "menuTitles.cockpit", type: 2, path: "/project/cockpit", component: "project/cockpit", icon: "LayoutDashboard", permission: "project:analytics:view", sort: 2 },
    // 五期（决策版）按钮级权限 — 数据分析查看
    { id: 370, parentId: 612, name: "AnalyticsView", title: "permissions.query", type: 3, permission: "project:analytics:view" },
    { id: 371, parentId: 613, name: "CockpitView", title: "permissions.query", type: 3, permission: "project:analytics:view" },
  ];

  for (const menu of menuData) {
    await prisma.sysMenu.upsert({
      where: { id: menu.id },
      update: {
        parentId: menu.parentId,
        name: menu.name,
        title: menu.title,
        type: menu.type,
        path: menu.path ?? null,
        component: menu.component ?? null,
        permission: menu.permission ?? null,
        icon: menu.icon ?? null,
        sort: menu.sort ?? 0,
        visible: (menu as { visible?: number }).visible ?? 1,
      },
      create: {
        id: menu.id,
        parentId: menu.parentId,
        name: menu.name,
        title: menu.title,
        type: menu.type,
        path: menu.path ?? null,
        component: menu.component ?? null,
        permission: menu.permission ?? null,
        icon: menu.icon ?? null,
        sort: menu.sort ?? 0,
        visible: (menu as { visible?: number }).visible ?? 1,
        status: 1,
        isFrame: 0,
      },
    });
  }

  // 8. Assign all menus to super_admin role
  const allMenuIds = menuData.map((m) => m.id);
  for (const menuId of allMenuIds) {
    await prisma.sysRoleMenu.upsert({
      where: { roleId_menuId: { roleId: superAdminRole.id, menuId } },
      update: {},
      create: { roleId: superAdminRole.id, menuId },
    });
  }

  // Assign basic menus to user role (dashboard)
  const userMenuIds = [1];
  for (const menuId of userMenuIds) {
    await prisma.sysRoleMenu.upsert({
      where: { roleId_menuId: { roleId: userRole.id, menuId } },
      update: {},
      create: { roleId: userRole.id, menuId },
    });
  }

  // 7. Seed SysFileConfig — if .env has S3 credentials and no master config exists in DB,
  //    auto-create one so StorageService can load from DB immediately.
  if (process.env.S3_ENDPOINT) {
    const existingMaster = await prisma.sysFileConfig.findFirst({
      where: { master: 1 },
    });
    if (!existingMaster) {
      await prisma.sysFileConfig.create({
        data: {
          name: "RustFS (Default)",
          storageType: "s3",
          endpoint: process.env.S3_ENDPOINT || "",
          region: process.env.S3_REGION || "us-east-1",
          accessKey: process.env.S3_ACCESS_KEY || "",
          secretKey: process.env.S3_SECRET_KEY || "",
          bucketName: process.env.S3_BUCKET || "nextjs-admin",
          domain: process.env.S3_PUBLIC_URL || process.env.S3_ENDPOINT || "",
          master: 1,
          status: 1,
          tenantId: 0,
          remark: "Auto-imported from .env environment variables",
        },
      });
      console.log("SysFileConfig: seeded master from .env S3 credentials");
    }
  }

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
