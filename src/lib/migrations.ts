// Pure, idempotent normalizers applied at read-time to whatever shape is
// sitting in localStorage/Supabase from an older version of the app, so a
// user's existing data upgrades transparently instead of needing an
// explicit migration step or breaking on load.

import type { Goal, Note, Task, UserStats } from '../types';

const LEGACY_STATUS_MAP: Record<string, Task['status']> = {
  todo: 'inbox',
  complete: 'done',
};

export function normalizeTask(raw: Partial<Task> & { status: string }): Task {
  const status = (LEGACY_STATUS_MAP[raw.status] ?? raw.status) as Task['status'];
  return {
    id: raw.id!,
    title: raw.title ?? '',
    description: raw.description ?? '',
    status,
    priority: raw.priority ?? 'medium',
    type: raw.type ?? 'one_time',
    xpReward: raw.xpReward ?? 50,
    isQuest: raw.isQuest ?? false,
    dueDate: raw.dueDate,
    startDate: raw.startDate,
    time: raw.time,
    recurrence: raw.recurrence ?? null,
    projectId: raw.projectId ?? null,
    noteId: raw.noteId ?? null,
    goalId: raw.goalId ?? null,
    tags: raw.tags ?? [],
    completedAt: raw.completedAt ?? (status === 'done' ? raw.createdAt : undefined),
    createdAt: raw.createdAt ?? new Date().toISOString(),
  };
}

export function normalizeNote(raw: Partial<Note>): Note {
  return {
    id: raw.id!,
    title: raw.title ?? '',
    content: raw.content ?? '',
    parentId: raw.parentId ?? null,
    icon: raw.icon,
    coverUrl: raw.coverUrl,
    tags: raw.tags ?? [],
    favorite: raw.favorite ?? false,
    archived: raw.archived ?? false,
    trashed: raw.trashed ?? false,
    projectId: raw.projectId ?? null,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? raw.createdAt ?? new Date().toISOString(),
    archivedAt: raw.archivedAt,
    trashedAt: raw.trashedAt,
  };
}

export function normalizeGoal(raw: Partial<Goal>): Goal {
  return {
    id: raw.id!,
    title: raw.title ?? '',
    measurement: raw.measurement ?? 'numeric',
    targetValue: raw.targetValue ?? 1,
    currentValue: raw.currentValue ?? 0,
    unit: raw.unit ?? '',
    period: raw.period ?? 'daily',
    category: raw.category ?? 'Kişisel',
    projectId: raw.projectId ?? null,
    linkedTaskIds: raw.linkedTaskIds ?? [],
    milestonesAwarded: raw.milestonesAwarded ?? [],
    archived: raw.archived ?? false,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    periodStart: raw.periodStart,
  };
}

export function normalizeStats(raw: Partial<UserStats>): UserStats {
  return {
    level: raw.level ?? 1,
    xp: raw.xp ?? 0,
    xpToNextLevel: raw.xpToNextLevel ?? 500,
    totalXp: raw.totalXp ?? raw.xp ?? 0,
    streak: raw.streak ?? 0,
    longestStreak: raw.longestStreak ?? raw.streak ?? 0,
    lastActiveDate: raw.lastActiveDate ?? new Date().toISOString().split('T')[0],
    username: raw.username,
    avatarUrl: raw.avatarUrl,
    focusMinutesToday: raw.focusMinutesToday ?? 0,
    focusMinutesDate: raw.focusMinutesDate,
  };
}
