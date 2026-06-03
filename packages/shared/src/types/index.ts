// ============================================================================
// 通用契约（前后端共用）
// ============================================================================

/** 统一响应信封（与后端 TransformInterceptor 输出对齐） */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
}

/** 分页查询参数 */
export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

/** 分页响应（与后端各 service 的分页返回形状对齐） */
export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ============================================================================
// 系统管理领域实体（与 Prisma schema 对齐，作为前后端唯一来源）
// ============================================================================

/** 用户信息 */
export interface SysUser {
  id: number;
  username: string;
  nickname?: string;
  email?: string;
  phone?: string;
  avatar?: string;
  gender: number;
  userType: string;
  status: number;
  isQuit: number;
  deptId?: number;
  createdAt: string;
  updatedAt: string;
  roles?: SysRole[];
  roleIds?: number[];
}

/** 角色信息 */
export interface SysRole {
  id: number;
  name: string;
  code: string;
  status: number;
  remark?: string;
  createdAt: string;
  updatedAt: string;
  menuIds?: number[];
}

/** 菜单信息 */
export interface SysMenu {
  id: number;
  parentId?: number | null;
  name: string;
  title: string;
  type: number;
  path?: string;
  component?: string;
  permission?: string;
  icon?: string;
  sort: number;
  visible: number;
  status: number;
  isFrame: number;
  createdAt: string;
  updatedAt: string;
  children?: SysMenu[];
}

/** 部门信息 */
export interface SysDept {
  id: number;
  parentId?: number | null;
  deptName: string;
  sort: number;
  leader?: string;
  phone?: string;
  email?: string;
  status: number;
  createdAt: string;
  updatedAt: string;
  children?: SysDept[];
}

/** 岗位信息 */
export interface SysPost {
  id: number;
  parentId?: number | null;
  postCode: string;
  postName: string;
  sort: number;
  status: number;
  remark?: string;
  createdAt: string;
  updatedAt: string;
  children?: SysPost[];
}

/** 字典类型 */
export interface SysDictType {
  id: number;
  dictName: string;
  dictType: string;
  status: number;
  remark?: string;
  createdAt: string;
  updatedAt: string;
}

/** 字典数据 */
export interface SysDictData {
  id: number;
  sort: number;
  dictLabel: string;
  dictValue: string;
  dictTypeId: number;
  status: number;
  remark?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * 配置项的值类型（递归 JSON）。
 * 拓宽为支持嵌套对象/数组，以容纳 emailTemplate（模板数组）、
 * sms（多 provider 凭证映射）、wechatMp（菜单树）等结构化配置。
 */
export type ConfigValue =
  | string
  | number
  | boolean
  | null
  | ConfigValue[]
  | { [key: string]: ConfigValue };

/** 系统配置分组 */
export interface SysConfigGroup {
  id: number;
  groupCode: string;
  groupName: string;
  groupIcon?: string;
  configValues: Record<string, ConfigValue>;
  sort: number;
  status: number;
  remark?: string;
  createdAt: string;
  updatedAt: string;
}

/** 租户信息 */
export interface SysTenant {
  id: number;
  tenantName: string;
  tenantCode: string;
  contactName?: string;
  contactPhone?: string;
  status: number;
  remark?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** 文件存储配置 */
export interface SysFileConfig {
  id: number;
  name: string;
  storageType: string;
  master: number;
  domain?: string | null;
  basePath?: string | null;
  bucketName?: string | null;
  accessKey?: string | null;
  secretKey?: string | null;
  endpoint?: string | null;
  region?: string | null;
  status: number;
  remark?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** 文件分组 */
export interface SysFileGroup {
  id: number;
  name: string;
  sort: number;
  createdAt: string;
  updatedAt: string;
}

/** 文件信息 */
export interface SysFile {
  id: number;
  originalName?: string | null;
  fileName: string;
  filePath: string;
  url?: string | null;
  fileSize: string;
  fileType?: string | null;
  fileSuffix?: string | null;
  storageType?: string | null;
  bucketName?: string | null;
  groupId?: number | null;
  remark?: string | null;
  createdAt: string;
}

/** 通知公告 */
export interface SysNotice {
  id: number;
  title: string;
  content?: string | null;
  noticeType: number;
  channels: string;
  targetType: number;
  targetIds?: string | null;
  status: number;
  createdAt: string;
  updatedAt: string;
}

/** 用户通知接收 */
export interface SysUserNotice {
  id: number;
  userId: number;
  noticeId: number;
  isRead: number;
  readTime?: string | null;
}

// ============================================================================
// 项目管理领域实体（与 Prisma project schema 对齐）
// ============================================================================

/** 项目（含列表/详情接口补充的统计字段） */
/** 项目分组 / 分类（自引用树） */
export interface ProjectGroup {
  id: number;
  parentId?: number | null;
  name: string;
  sort: number;
  remark?: string | null;
  createBy?: number | null;
  updateBy?: number | null;
  tenantId?: number | null;
  createdAt: string;
  updatedAt: string;
  // 接口补充字段
  children?: ProjectGroup[];
  projectCount?: number;
}

export interface Project {
  id: number;
  projectNo: string;
  name: string;
  groupId?: number | null;
  projectType?: string | null;
  priority: number;
  status: number;
  ownerId?: number | null;
  description?: string | null;
  progress: number;
  planStart?: string | null;
  planEnd?: string | null;
  actualEnd?: string | null;
  sort: number;
  remark?: string | null;
  createBy?: number | null;
  updateBy?: number | null;
  tenantId?: number | null;
  createdAt: string;
  updatedAt: string;
  // 接口补充字段
  ownerName?: string | null;
  groupName?: string | null;
  memberCount?: number;
  taskCount?: number;
  taskDoneCount?: number;
}

/** 项目成员（含用户信息补充字段） */
export interface ProjectMember {
  id: number;
  projectId: number;
  userId: number;
  roleType: number;
  costRate: number; // 人员费率（元/工时，基础录入），实际人力成本 = 工时 × 费率
  joinedAt: string;
  createdAt: string;
  updatedAt: string;
  // 接口补充字段
  userName?: string | null;
  nickName?: string | null;
}

/** 项目阶段（含任务统计补充字段） */
export interface ProjectStage {
  id: number;
  projectId: number;
  name: string;
  ownerId?: number | null;
  status: number;
  progress: number;
  isMilestone?: number;
  planStart?: string | null;
  planEnd?: string | null;
  sort: number;
  remark?: string | null;
  createdAt: string;
  updatedAt: string;
  // 接口补充字段
  taskCount?: number;
  taskDoneCount?: number;
}

/** 项目任务（含名称补充字段） */
export interface ProjectTask {
  id: number;
  projectId: number;
  stageId?: number | null;
  parentId?: number | null;
  taskType: number; // 1任务组(分组线) 2任务(线) 3里程碑(点)
  title: string;
  description?: string | null;
  assigneeId?: number | null;
  priority: number;
  status: number;
  progress: number;
  planStart?: string | null;
  dueDate?: string | null;
  finishedAt?: string | null;
  sort: number;
  remark?: string | null;
  createdAt: string;
  updatedAt: string;
  // 接口补充字段
  assigneeName?: string | null;
  projectName?: string | null;
  stageName?: string | null;
  children?: ProjectTask[];
}

/** 任务依赖关系（甘特图依赖连线：前置 -> 后置） */
export interface ProjectTaskDependency {
  id: number;
  projectId: number;
  fromTaskId: number;
  toTaskId: number;
  type: number; // 1 FS 2 SS 3 FF 4 SF
  createdAt: string;
  updatedAt: string;
}

/** 甘特图数据：任务树 + 依赖 */
export interface ProjectGanttData {
  tasks: ProjectTask[];
  deps: ProjectTaskDependency[];
}

/** 项目动态 / 操作日志 */
export interface ProjectActivity {
  id: number;
  projectId: number;
  action: string;
  targetType?: string | null;
  targetId?: number | null;
  detail?: string | null;
  operatorId?: number | null;
  createdAt: string;
}

/** 我的任务状态统计 */
export interface MyTaskStats {
  pending: number;
  doing: number;
  done: number;
  overdue: number;
}

/** 任务评论（协同版，含作者补充字段） */
export interface ProjectTaskComment {
  id: number;
  projectId: number;
  taskId: number;
  content: string;
  createBy?: number | null;
  updateBy?: number | null;
  createdAt: string;
  updatedAt: string;
  // 接口补充字段
  authorName?: string | null;
  authorAvatar?: string | null;
}

/** 项目 / 任务附件（协同版，含上传人补充字段） */
export interface ProjectAttachment {
  id: number;
  projectId: number;
  taskId?: number | null;
  fileId: number;
  fileName: string;
  url?: string | null;
  fileSize: string;
  fileSuffix?: string | null;
  createBy?: number | null;
  createdAt: string;
  // 接口补充字段
  uploaderName?: string | null;
}

// ── 三期（管控版） ──────────────────────────────────────────

/** 风险管理 */
export interface ProjectRisk {
  id: number;
  projectId: number;
  title: string;
  category?: string | null;
  probability: number;
  impact: number;
  level: number;
  status: number;
  strategy?: string | null;
  ownerId?: number | null;
  dueDate?: string | null;
  createdAt: string;
  updatedAt: string;
  ownerIdName?: string | null;
}

/** 问题管理 */
export interface ProjectIssue {
  id: number;
  projectId: number;
  taskId?: number | null;
  title: string;
  description?: string | null;
  priority: number;
  status: number;
  assigneeId?: number | null;
  dueDate?: string | null;
  resolution?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  assigneeIdName?: string | null;
}

/** 变更管理 */
export interface ProjectChange {
  id: number;
  projectId: number;
  title: string;
  changeType?: string | null;
  reason?: string | null;
  content?: string | null;
  impact?: string | null;
  status: number;
  approvalId?: number | null;
  createBy?: number | null;
  createdAt: string;
  updatedAt: string;
  createByName?: string | null;
}

/** 审批（通用） */
export interface ProjectApproval {
  id: number;
  projectId: number;
  bizType: string;
  bizId?: number | null;
  title: string;
  applicantId?: number | null;
  approverId?: number | null;
  status: number;
  comment?: string | null;
  approvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  applicantIdName?: string | null;
  approverIdName?: string | null;
}

/** 项目验收 */
export interface ProjectAcceptance {
  id: number;
  projectId: number;
  title: string;
  content?: string | null;
  conclusion: number;
  acceptorId?: number | null;
  acceptedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  acceptorIdName?: string | null;
}

// ===== Phase 4 经营管理层 =====

/** 工时记录 */
export interface ProjectTimelog {
  id: number;
  projectId: number;
  taskId?: number | null;
  userId: number;
  workDate: string;
  hours: number;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
  userIdName?: string | null;
}

/** 资源利用率行（由任务分配 + 工时填报派生，只读） */
export interface ProjectResourceUtilization {
  userId: number;
  userName?: string | null;
  roleType: number;
  costRate: number;
  assignedTasks: number;
  openTasks: number;
  overdueTasks: number;
  doneTasks: number;
  hours: number;
  laborCost: number;
}

/** 人员负载（跨项目按人聚合 进行中/待办任务，派生只读） */
export interface ProjectPersonnelLoad {
  userId: number;
  userName?: string | null;
  projectCount: number;
  activeTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  totalHours: number;
  projects: string[];
  overloaded: boolean;
}

/** 项目预算条目 */
export interface ProjectBudget {
  id: number;
  projectId: number;
  category?: string | null;
  name: string;
  amount: number;
  remark?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** 预算 vs 实际成本偏差汇总（实际成本 = 人力折算 + 非人力支出） */
export interface ProjectBudgetSummary {
  projectId: number;
  totalBudget: number;
  laborCost: number;
  expenseCost: number;
  totalCost: number;
  variance: number;
  usageRate: number;
  overBudget: boolean;
}

/** 实际成本汇总（人力工时折算 + 非人力支出 vs 预算，派生只读） */
export interface ProjectCostSummary {
  projectId: number;
  laborCost: number;
  expenseCost: number;
  actualCost: number;
  totalBudget: number;
  variance: number;
  executionRate: number;
  overBudget: boolean;
  laborByUser: {
    userId: number;
    userName?: string | null;
    hours: number;
    rate: number;
    cost: number;
  }[];
  expenseByCategory: { category?: string | null; amount: number }[];
  budgetByCategory: { category?: string | null; amount: number }[];
}

/** 项目成本记录 */
export interface ProjectCost {
  id: number;
  projectId: number;
  budgetId?: number | null;
  category?: string | null;
  name: string;
  amount: number;
  costDate?: string | null;
  source: number;
  remark?: string | null;
  createdAt: string;
  updatedAt: string;
}

