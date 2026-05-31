// 系统管理相关类型定义
//
// 领域实体类型（SysUser / SysRole / ... / SysConfigGroup）统一来源于 @repo/shared，
// 作为前后端共用契约。本文件仅保留前端 UI 专用的查询参数与枚举映射。

export type {
  SysUser,
  SysRole,
  SysMenu,
  SysDept,
  SysPost,
  SysDictType,
  SysDictData,
  SysConfigGroup,
  ConfigValue,
  PageResult,
  SysTenant,
  SysFileConfig,
  SysFileGroup,
  SysFile,
  SysNotice,
  SysUserNotice,
} from "@repo/shared"

// ============================================================================
// 前端查询参数（UI 专用）
// ============================================================================

/** 用户查询参数 */
export interface UserQueryParams {
  page?: number
  pageSize?: number
  username?: string
  nickname?: string
  phone?: string
  status?: number | string
  deptId?: number
  beginTime?: string
  endTime?: string
}

/** 角色查询参数 */
export interface RoleQueryParams {
  page?: number
  pageSize?: number
  name?: string
  code?: string
  status?: number | string
}

/** 岗位查询参数 */
export interface PostQueryParams {
  page?: number
  pageSize?: number
  postName?: string
  postCode?: string
  status?: number | string
}

// ============================================================================
// 前端枚举映射（UI 专用）
// ============================================================================

/** 状态枚举 */
export const STATUS_MAP: Record<number, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  0: { label: 'common.status.disabled', variant: 'destructive' },
  1: { label: 'common.status.normal', variant: 'default' },
}

/** 性别枚举 */
export const GENDER_MAP: Record<number, string> = {
  0: 'common.gender.0',
  1: 'common.gender.1',
  2: 'common.gender.2',
}

/** 菜单类型枚举：1=目录, 2=菜单, 3=按钮（与后端一致） */
export const MENU_TYPE_MAP: Record<number, string> = {
  1: 'system.menu.type.1',
  2: 'system.menu.type.2',
  3: 'system.menu.type.3',
}
