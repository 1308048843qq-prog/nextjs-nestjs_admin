// 项目管理相关类型定义
//
// 领域实体类型统一来源于 @repo/shared，作为前后端共用契约。
// 本文件仅保留前端 UI 专用的查询参数。

export type {
  Project,
  ProjectGroup,
  ProjectMember,
  ProjectStage,
  ProjectTask,
  ProjectTaskDependency,
  ProjectGanttData,
  ProjectActivity,
  ProjectTaskComment,
  ProjectAttachment,
  ProjectRisk,
  ProjectIssue,
  ProjectChange,
  ProjectApproval,
  ProjectAcceptance,
  ProjectTimelog,
  ProjectResourceUtilization,
  ProjectPersonnelLoad,
  ProjectBudget,
  ProjectBudgetSummary,
  ProjectCost,
  ProjectCostSummary,
  MyTaskStats,
  PageResult,
} from "@repo/shared"

/** 项目台账查询参数 */
export interface ProjectQueryParams {
  page?: number
  pageSize?: number
  name?: string
  projectNo?: string
  status?: number | string
  priority?: number | string
  projectType?: string
  ownerId?: number
  groupId?: number
}

/** 项目任务查询参数 */
export interface TaskQueryParams {
  page?: number
  pageSize?: number
  projectId?: number
  stageId?: number
  status?: number | string
  priority?: number | string
  assigneeId?: number
  title?: string
}

/** 我的任务查询参数 */
export interface MyTaskQueryParams {
  page?: number
  pageSize?: number
  status?: number | string
}
