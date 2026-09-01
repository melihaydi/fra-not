import type { GoalPeriod } from '../types';
import { startOfMonth, startOfWeek } from './date';

/** The start-date of the period a goal's progress currently belongs to, or
 * null for a long-term goal which never rolls over. */
export function currentPeriodStart(period: GoalPeriod, today: string): string | null {
  if (period === 'daily') return today;
  if (period === 'weekly') return startOfWeek(today);
  if (period === 'monthly') return startOfMonth(today);
  return null;
}
