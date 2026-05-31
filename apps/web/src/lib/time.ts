/**
 * Time utility functions for consistent time handling across the application.
 * Standardized on the dayjs wrapper (@/lib/dayjs).
 */
import dayjs from '@/lib/dayjs'

/**
 * Format Date object to YYYY-MM-DD HH:mm:ss
 */
export function formatDateTimeObject(date: Date): string {
  return dayjs(date).format('YYYY-MM-DD HH:mm:ss')
}
