import type { TaskPriority, UserStats } from '../types';

// Single source of truth for the progression curve and all XP reward
// values. Every place that grants XP (task completion, habits, goals,
// projects, focus sessions) imports from here instead of hard-coding a
// number, so the curve can be tuned once.

const LEVEL_BASE_XP = 500;
const LEVEL_GROWTH = 1.25;

export function xpThresholdForLevel(level: number): number {
  return Math.floor(LEVEL_BASE_XP * Math.pow(LEVEL_GROWTH, Math.max(0, level - 1)));
}

export const XP_REWARDS = {
  taskByPriority: {
    critical: 150,
    high: 100,
    medium: 50,
    low: 25,
  } as Record<TaskPriority, number>,
  habitCompleted: 20,
  goalMilestone: 100,
  projectMilestone: 200,
  focusSession: 30,
};

export const GOAL_MILESTONE_THRESHOLDS = [25, 50, 75, 100];

// Focus sessions are the one "repeat the same trivial action" vector in
// the app, so they're capped — beyond this many rewarded sessions in a
// day, logging a session still records the time but grants 0 XP.
export const MAX_REWARDED_FOCUS_SESSIONS_PER_DAY = 4;

export interface XpApplyResult {
  stats: UserStats;
  leveledUp: boolean;
  levelsGained: number;
}

/** Pure function: apply a signed XP delta to stats, rolling level up/down. */
export function applyXpDelta(stats: UserStats, amount: number): XpApplyResult {
  let xp = stats.xp + amount;
  let level = stats.level;
  let threshold = stats.xpToNextLevel || xpThresholdForLevel(level);
  let levelsGained = 0;

  while (xp >= threshold) {
    xp -= threshold;
    level += 1;
    threshold = xpThresholdForLevel(level);
    levelsGained += 1;
  }

  // Leveling down only happens when undoing a completion; never drop below
  // level 1 / 0 xp so a single undo can't corrupt earlier progress.
  while (xp < 0 && level > 1) {
    level -= 1;
    threshold = xpThresholdForLevel(level);
    xp += threshold;
  }
  if (level <= 1 && xp < 0) xp = 0;

  return {
    stats: {
      ...stats,
      xp,
      level,
      xpToNextLevel: threshold,
      totalXp: Math.max(0, stats.totalXp + amount),
    },
    leveledUp: levelsGained > 0,
    levelsGained,
  };
}

export function xpProgressPercent(stats: UserStats): number {
  if (!stats.xpToNextLevel) return 0;
  return Math.min(100, Math.max(0, Math.round((stats.xp / stats.xpToNextLevel) * 100)));
}
