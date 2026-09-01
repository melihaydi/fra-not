// Fra-NOT domain model.
//
// Single source of truth principle: every entity below is stored exactly
// once (as one useSyncedStorage-backed collection in AppDataContext).
// Cross-entity "relations" are always a foreign key living on the child
// (Task.projectId, Note.projectId, CalendarEvent.taskId, ...) — never a
// duplicated array of ids on both sides. Anything that looks like a
// relation elsewhere (a note's "related tasks", a project's "recent
// activity") is a computed selector over these ids, not stored state.

export type ID = string;

// ---------------------------------------------------------------------------
// User / progression
// ---------------------------------------------------------------------------

export interface UserStats {
  level: number;
  xp: number; // xp within the current level
  xpToNextLevel: number;
  totalXp: number; // lifetime XP earned, monotonically increasing (achievements/stats)
  streak: number; // consecutive days with at least one completed task/habit
  longestStreak: number;
  lastActiveDate: string; // YYYY-MM-DD, last date streak/XP activity was recorded
  username?: string;
  avatarUrl?: string;
  focusMinutesToday?: number;
  focusMinutesDate?: string; // YYYY-MM-DD the focusMinutesToday counter applies to
}

// ---------------------------------------------------------------------------
// Projects — the relationship layer between Notes / Tasks / Calendar / Goals
// ---------------------------------------------------------------------------

export type ProjectStatus = 'active' | 'completed' | 'archived';

export interface Project {
  id: ID;
  name: string;
  description?: string;
  icon?: string; // emoji
  color: string; // css color / var()
  status: ProjectStatus;
  createdAt: string;
  archivedAt?: string;
  milestoneAwarded?: boolean; // 100%-complete XP bonus, granted at most once
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

export type TaskStatus = 'inbox' | 'today' | 'in_progress' | 'waiting' | 'done';
export type TaskPriority = 'critical' | 'high' | 'medium' | 'low';
export type TaskType = 'one_time' | 'daily' | 'weekly' | 'recurring' | 'habit' | 'project';

export interface TaskRecurrence {
  freq: 'daily' | 'weekly' | 'monthly';
  interval?: number; // every N units, default 1
  daysOfWeek?: number[]; // 0=Sun..6=Sat, for weekly
}

export interface Task {
  id: ID;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  type: TaskType;
  xpReward: number;
  isQuest: boolean; // legacy flavor flag: renders the "quest" badge
  dueDate?: string; // YYYY-MM-DD
  startDate?: string; // YYYY-MM-DD
  time?: string; // HH:mm
  recurrence?: TaskRecurrence | null;
  projectId?: ID | null;
  noteId?: ID | null;
  goalId?: ID | null;
  tags: string[];
  completedAt?: string;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

export interface Note {
  id: ID;
  title: string;
  content: string; // markdown
  parentId: ID | null;
  icon?: string; // emoji
  coverUrl?: string;
  tags: string[];
  favorite: boolean;
  archived: boolean;
  trashed: boolean;
  projectId?: ID | null;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
  trashedAt?: string;
}

// ---------------------------------------------------------------------------
// Calendar
// ---------------------------------------------------------------------------

export interface CalendarEvent {
  id: ID;
  title: string;
  description?: string;
  date: string; // YYYY-MM-DD
  startTime?: string;
  endTime?: string;
  allDay?: boolean;
  color?: string;
  reminderMinutes?: number | null;
  recurrence?: TaskRecurrence | null;
  projectId?: ID | null;
  taskId?: ID | null;
  noteId?: ID | null;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Goals
// ---------------------------------------------------------------------------

export type GoalMeasurement = 'numeric' | 'percentage' | 'checkbox' | 'duration' | 'count';
export type GoalPeriod = 'daily' | 'weekly' | 'monthly' | 'longterm';

export interface Goal {
  id: ID;
  title: string;
  measurement: GoalMeasurement;
  targetValue: number;
  currentValue: number;
  unit: string;
  period: GoalPeriod;
  category: string;
  projectId?: ID | null;
  linkedTaskIds: ID[]; // completing one of these auto-increments progress
  milestonesAwarded: number[]; // percentage thresholds (25/50/75/100) already XP-rewarded
  archived: boolean;
  createdAt: string;
  periodStart?: string; // YYYY-MM-DD, when the current period's progress began
}

// ---------------------------------------------------------------------------
// Habits
// ---------------------------------------------------------------------------

export type HabitRecurrence = 'daily' | 'weekly' | 'custom';

export interface Habit {
  id: ID;
  title: string;
  icon?: string;
  color: string;
  recurrence: HabitRecurrence;
  daysOfWeek?: number[]; // used for weekly/custom
  history: Record<string, boolean>; // YYYY-MM-DD -> completed
  streak: number;
  longestStreak: number;
  xpReward: number;
  projectId?: ID | null;
  archived: boolean;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// XP ledger + achievements
// ---------------------------------------------------------------------------

export type XPSource = 'task' | 'habit' | 'goal' | 'project' | 'focus' | 'achievement' | 'manual';

export interface XPTransaction {
  id: ID;
  amount: number;
  source: XPSource;
  sourceId?: ID;
  reason: string;
  createdAt: string;
}

export interface AchievementUnlock {
  id: string; // matches an AchievementDef.id from lib/achievements.ts
  unlockedAt: string;
}

// ---------------------------------------------------------------------------
// Reminders / activity (lightweight — architected for growth, not overbuilt)
// ---------------------------------------------------------------------------

export interface ActivityLogEntry {
  id: ID;
  type: 'task_completed' | 'habit_completed' | 'goal_progress' | 'goal_completed' | 'project_created' | 'note_created' | 'level_up' | 'achievement_unlocked';
  message: string;
  projectId?: ID | null;
  createdAt: string;
}
