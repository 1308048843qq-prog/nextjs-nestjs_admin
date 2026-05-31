/**
 * i18n enum key mappers.
 *
 * These are pure, framework-agnostic helpers (no React / i18next imports).
 * Each function maps a numeric enum value to the corresponding i18n KEY
 * string. The CALLER is responsible for applying `t()` to the returned key,
 * e.g. `t(statusKey(user.status))`.
 *
 * The keys returned here must exist in both locale files
 * (apps/web/src/i18n/locales/{zh,en}.json).
 */

/**
 * Generic enabled/disabled status (e.g. user/role/menu/dept/post status).
 * Convention: 1 = normal/enabled, 0 = disabled.
 */
export function statusKey(status: number): string {
  return status === 1 ? "common.status.normal" : "common.status.disabled"
}

/**
 * Gender. 0 = Unknown, 1 = Male, 2 = Female.
 * Any unexpected value falls back to Unknown.
 */
export function genderKey(gender: number): string {
  const n = gender === 1 || gender === 2 ? gender : 0
  return `common.gender.${n}`
}

/**
 * Menu type. 1 = Directory, 2 = Menu, 3 = Button.
 * Any unexpected value falls back to Directory.
 */
export function menuTypeKey(type: number): string {
  const n = type === 2 || type === 3 ? type : 1
  return `system.menu.type.${n}`
}

/**
 * Scheduled job status. 0 = Paused, 1 = Running.
 * Any unexpected value falls back to Paused.
 */
export function jobStatusKey(status: number): string {
  const n = status === 1 ? 1 : 0
  return `monitor.job.status.${n}`
}

/**
 * Scheduled job concurrency flag. 0 = Allowed, 1 = Forbidden.
 * Any unexpected value falls back to Allowed.
 */
export function jobConcurrentKey(concurrent: number): string {
  const n = concurrent === 1 ? 1 : 0
  return `monitor.job.concurrent.${n}`
}

/**
 * Operation-log business type.
 * 0 = Other, 1 = Create, 2 = Update, 3 = Delete, 4 = Query, 5 = Export, 6 = Import.
 * Any value outside 0..6 falls back to Other (0).
 */
export function operBusinessTypeKey(businessType: number): string {
  const n =
    Number.isInteger(businessType) && businessType >= 1 && businessType <= 6
      ? businessType
      : 0
  return `monitor.operLog.businessType.${n}`
}
