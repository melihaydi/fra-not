import type { Habit } from '../types';
import { addDays, todayISO } from './date';

export function isScheduledDay(habit: Habit, dateStr: string): boolean {
  if (habit.recurrence === 'daily') return true;
  const day = new Date(`${dateStr}T00:00:00`).getDay();
  const days = habit.daysOfWeek && habit.daysOfWeek.length ? habit.daysOfWeek : [0, 1, 2, 3, 4, 5, 6];
  return days.includes(day);
}

/** Recomputes current + longest streak from a habit's completion history. */
export function computeStreak(habit: Habit): { streak: number; longestStreak: number } {
  const today = todayISO();

  let streak = 0;
  let cursor = today;
  for (let i = 0; i < 400; i++) {
    if (isScheduledDay(habit, cursor)) {
      if (habit.history[cursor]) {
        streak++;
      } else if (cursor !== today) {
        break;
      }
    }
    cursor = addDays(cursor, -1);
  }

  const dates = Object.keys(habit.history).sort();
  let longest = 0;
  if (dates.length) {
    let run = 0;
    let c = dates[0];
    while (c <= today) {
      if (isScheduledDay(habit, c)) {
        if (habit.history[c]) {
          run++;
          longest = Math.max(longest, run);
        } else {
          run = 0;
        }
      }
      c = addDays(c, 1);
    }
  }

  return { streak, longestStreak: Math.max(longest, streak, habit.longestStreak ?? 0) };
}
