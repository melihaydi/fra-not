import { useEffect, useMemo, type ReactNode } from 'react';
import { AppDataContext, type AppDataSnapshot, type AppDataValue, type NewEventInput, type NewGoalInput, type NewHabitInput, type NewProjectInput, type NewTaskInput, type ProjectComputed } from './app-data-context';
import { useSyncedStorage } from '../hooks/useSyncedStorage';
import { useAuth } from '../context/useAuth';
import { makeId } from '../lib/id';
import { todayISO } from '../lib/date';
import { applyXpDelta, GOAL_MILESTONE_THRESHOLDS, MAX_REWARDED_FOCUS_SESSIONS_PER_DAY, XP_REWARDS } from '../lib/xp';
import { ACHIEVEMENTS, type AchievementSnapshot } from '../lib/achievements';
import { normalizeGoal, normalizeNote, normalizeStats, normalizeTask } from '../lib/migrations';
import { computeStreak } from '../lib/habits';
import { currentPeriodStart } from '../lib/goals';
import type {
  AchievementUnlock,
  ActivityLogEntry,
  CalendarEvent,
  Goal,
  Habit,
  Note,
  Project,
  Task,
  TaskStatus,
  UserStats,
  XPTransaction,
} from '../types';

const ACTIVITY_LOG_CAP = 200;

const INITIAL_STATS: UserStats = {
  level: 1,
  xp: 0,
  xpToNextLevel: 500,
  totalXp: 0,
  streak: 0,
  longestStreak: 0,
  lastActiveDate: todayISO(),
};

export function AppDataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const syncId = user?.id ?? null;

  const [rawStats, setStats] = useSyncedStorage<UserStats>('fvt-stats', INITIAL_STATS, syncId);
  const [rawNotes, setNotes] = useSyncedStorage<Note[]>('fvt-notes', [], syncId);
  const [rawTasks, setTasks] = useSyncedStorage<Task[]>('fvt-tasks', [], syncId);
  const [events, setEvents] = useSyncedStorage<CalendarEvent[]>('fvt-events', [], syncId);
  const [rawGoals, setGoals] = useSyncedStorage<Goal[]>('fvt-goals', [], syncId);
  const [projects, setProjects] = useSyncedStorage<Project[]>('fvt-projects', [], syncId);
  const [habits, setHabits] = useSyncedStorage<Habit[]>('fvt-habits', [], syncId);
  const [xpTransactions, setXpTransactions] = useSyncedStorage<XPTransaction[]>('fvt-xp-log', [], syncId);
  const [achievements, setAchievements] = useSyncedStorage<AchievementUnlock[]>('fvt-achievements', [], syncId);
  const [activityLog, setActivityLog] = useSyncedStorage<ActivityLogEntry[]>('fvt-activity', [], syncId);

  // Read-time normalization: legacy/older shapes upgrade transparently
  // instead of needing an explicit one-off migration step.
  const stats = useMemo(() => normalizeStats(rawStats), [rawStats]);
  const notes = useMemo(() => rawNotes.map(normalizeNote), [rawNotes]);
  const tasks = useMemo(() => rawTasks.map((t) => normalizeTask(t as Task)), [rawTasks]);
  const goals = useMemo(() => rawGoals.map(normalizeGoal), [rawGoals]);

  const pushActivity = (entry: Omit<ActivityLogEntry, 'id' | 'createdAt'>) => {
    setActivityLog((prev) => [{ id: makeId('act'), createdAt: new Date().toISOString(), ...entry }, ...prev].slice(0, ACTIVITY_LOG_CAP));
  };

  // ---------------------------------------------------------------------
  // XP + streak (single funnel every XP-granting action goes through)
  // ---------------------------------------------------------------------
  const grantXp: AppDataValue['grantXp'] = (amount, source, sourceId, reason) => {
    if (amount === 0) return;
    setStats((prev) => {
      const normalized = normalizeStats(prev);
      const { stats: next, leveledUp } = applyXpDelta(normalized, amount);
      let result = next;
      if (amount > 0) {
        const today = todayISO();
        if (normalized.lastActiveDate === today) {
          // already counted today; streak unchanged
        } else if (normalized.lastActiveDate === addDaysLocal(today, -1)) {
          result = { ...result, streak: normalized.streak + 1 };
        } else {
          result = { ...result, streak: 1 };
        }
        result = { ...result, lastActiveDate: today, longestStreak: Math.max(result.longestStreak, result.streak) };
      }
      if (leveledUp) {
        pushActivity({ type: 'level_up', message: `Level ${next.level}'e ulaştın!` });
      }
      return result;
    });
    setXpTransactions((prev) => [{ id: makeId('xp'), amount, source, sourceId, reason, createdAt: new Date().toISOString() }, ...prev].slice(0, 2000));
  };

  function addDaysLocal(dateStr: string, days: number): string {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d + days);
    const tz = dt.getTimezoneOffset() * 60000;
    return new Date(dt.getTime() - tz).toISOString().split('T')[0];
  }

  const logFocusSession: AppDataValue['logFocusSession'] = (minutes) => {
    const today = todayISO();
    const sessionsToday = xpTransactions.filter((t) => t.source === 'focus' && t.createdAt.startsWith(today)).length;
    const rewarded = sessionsToday < MAX_REWARDED_FOCUS_SESSIONS_PER_DAY;
    setStats((prev) => {
      const normalized = normalizeStats(prev);
      const sameDay = normalized.focusMinutesDate === today;
      return { ...normalized, focusMinutesDate: today, focusMinutesToday: (sameDay ? normalized.focusMinutesToday ?? 0 : 0) + minutes };
    });
    grantXp(rewarded ? XP_REWARDS.focusSession : 0, 'focus', undefined, `${minutes} dakikalık odak seansı`);
    if (rewarded) pushActivity({ type: 'task_completed', message: `${minutes} dakikalık odak seansı tamamlandı` });
  };

  // ---------------------------------------------------------------------
  // Projects
  // ---------------------------------------------------------------------
  const addProject = (input: NewProjectInput): Project => {
    const project: Project = {
      id: makeId('proj'),
      name: input.name,
      description: input.description ?? '',
      icon: input.icon,
      color: input.color ?? 'var(--accent)',
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    setProjects((prev) => [project, ...prev]);
    pushActivity({ type: 'project_created', message: `"${project.name}" projesi oluşturuldu`, projectId: project.id });
    return project;
  };

  const updateProject: AppDataValue['updateProject'] = (id, patch) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const archiveProject: AppDataValue['archiveProject'] = (id) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, status: 'archived', archivedAt: new Date().toISOString() } : p)));
  };

  const restoreProject: AppDataValue['restoreProject'] = (id) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, status: 'active', archivedAt: undefined } : p)));
  };

  const deleteProject: AppDataValue['deleteProject'] = (id) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    setTasks((prev) => prev.map((t) => (t.projectId === id ? { ...t, projectId: null } : t)));
    setNotes((prev) => prev.map((n) => (n.projectId === id ? { ...n, projectId: null } : n)));
    setEvents((prev) => prev.map((e) => (e.projectId === id ? { ...e, projectId: null } : e)));
    setGoals((prev) => prev.map((g) => (g.projectId === id ? { ...g, projectId: null } : g)));
  };

  const getProjectComputed = (id: string): ProjectComputed | null => {
    const project = projects.find((p) => p.id === id);
    if (!project) return null;
    const pTasks = tasks.filter((t) => t.projectId === id);
    const pNotes = notes.filter((n) => n.projectId === id && !n.trashed);
    const pEvents = events.filter((e) => e.projectId === id);
    const pGoals = goals.filter((g) => g.projectId === id);
    const done = pTasks.filter((t) => t.status === 'done').length;
    const taskCompletion = pTasks.length ? Math.round((done / pTasks.length) * 100) : 0;
    const xpEarned = xpTransactions
      .filter((t) => (t.source === 'task' && pTasks.some((pt) => pt.id === t.sourceId)) || (t.source === 'project' && t.sourceId === id))
      .reduce((sum, t) => sum + Math.max(0, t.amount), 0);
    const today = todayISO();
    const upcomingDeadlines = pTasks
      .filter((t) => t.status !== 'done' && t.dueDate && t.dueDate >= today)
      .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
      .slice(0, 5);
    return { project, tasks: pTasks, notes: pNotes, events: pEvents, goals: pGoals, taskCompletion, xpEarned, upcomingDeadlines };
  };

  // ---------------------------------------------------------------------
  // Tasks
  // ---------------------------------------------------------------------
  const addTask = (input: NewTaskInput): Task => {
    const priority = input.priority ?? 'medium';
    const task: Task = {
      id: makeId('task'),
      title: input.title,
      description: input.description ?? '',
      status: input.status ?? 'inbox',
      priority,
      type: 'one_time',
      xpReward: input.xpReward ?? XP_REWARDS.taskByPriority[priority],
      isQuest: input.isQuest ?? false,
      dueDate: input.dueDate,
      startDate: input.startDate,
      time: input.time,
      recurrence: null,
      projectId: input.projectId ?? null,
      noteId: input.noteId ?? null,
      goalId: input.goalId ?? null,
      tags: input.tags ?? [],
      createdAt: new Date().toISOString(),
    };
    setTasks((prev) => [task, ...prev]);
    return task;
  };

  const updateTask: AppDataValue['updateTask'] = (id, patch) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const setTaskStatus: AppDataValue['setTaskStatus'] = (id, status) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const wasDone = task.status === 'done';
    const willBeDone = status === 'done';

    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status, completedAt: willBeDone ? new Date().toISOString() : undefined } : t)));

    if (willBeDone && !wasDone) {
      grantXp(task.xpReward, 'task', task.id, `Görev tamamlandı: "${task.title}"`);
      pushActivity({ type: 'task_completed', message: `"${task.title}" tamamlandı`, projectId: task.projectId ?? undefined });
      const linked = goals.filter((g) => g.linkedTaskIds.includes(id));
      linked.forEach((g) => adjustGoalValue(g.id, 1));
      if (task.goalId && !linked.some((g) => g.id === task.goalId)) adjustGoalValue(task.goalId, 1);
      maybeAwardProjectMilestone(task.projectId ?? null, prevTasksAfterCompletion(id));
    } else if (!willBeDone && wasDone) {
      grantXp(-task.xpReward, 'task', task.id, `Görev geri alındı: "${task.title}"`);
      const linked = goals.filter((g) => g.linkedTaskIds.includes(id));
      linked.forEach((g) => adjustGoalValue(g.id, -1));
      if (task.goalId && !linked.some((g) => g.id === task.goalId)) adjustGoalValue(task.goalId, -1);
    }
  };

  // Snapshot of tasks as they'll be right after this status change, used
  // only to decide whether a project just hit 100% completion.
  const prevTasksAfterCompletion = (justCompletedId: string): Task[] =>
    tasks.map((t) => (t.id === justCompletedId ? { ...t, status: 'done' as TaskStatus } : t));

  const maybeAwardProjectMilestone = (projectId: string | null, updatedTasks: Task[]) => {
    if (!projectId) return;
    const project = projects.find((p) => p.id === projectId);
    if (!project || project.milestoneAwarded) return;
    const pTasks = updatedTasks.filter((t) => t.projectId === projectId);
    if (pTasks.length === 0) return;
    const allDone = pTasks.every((t) => t.status === 'done');
    if (!allDone) return;
    setProjects((prev) => prev.map((p) => (p.id === projectId ? { ...p, milestoneAwarded: true } : p)));
    grantXp(XP_REWARDS.projectMilestone, 'project', projectId, `Proje tamamlandı: "${project.name}"`);
    pushActivity({ type: 'project_created', message: `"${project.name}" projesi %100 tamamlandı`, projectId });
  };

  const deleteTask: AppDataValue['deleteTask'] = (id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  // ---------------------------------------------------------------------
  // Notes
  // ---------------------------------------------------------------------
  const addNote: AppDataValue['addNote'] = (parentId = null, projectId = null) => {
    const note: Note = {
      id: makeId('note'),
      title: 'Başlıksız Sayfa',
      content: '',
      parentId,
      tags: [],
      favorite: false,
      archived: false,
      trashed: false,
      projectId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setNotes((prev) => [note, ...prev]);
    pushActivity({ type: 'note_created', message: `"${note.title}" oluşturuldu`, projectId: projectId ?? undefined });
    return note;
  };

  const updateNote: AppDataValue['updateNote'] = (id, patch) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n)));
  };

  const toggleFavoriteNote: AppDataValue['toggleFavoriteNote'] = (id) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, favorite: !n.favorite } : n)));
  };

  const archiveNote: AppDataValue['archiveNote'] = (id) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, archived: true, archivedAt: new Date().toISOString() } : n)));
  };

  const restoreNote: AppDataValue['restoreNote'] = (id) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, archived: false, trashed: false, archivedAt: undefined, trashedAt: undefined } : n)));
  };

  const trashNote: AppDataValue['trashNote'] = (id) => {
    const getChildIds = (parentId: string): string[] => {
      const children = notes.filter((n) => n.parentId === parentId);
      return [parentId, ...children.flatMap((c) => getChildIds(c.id))];
    };
    const ids = new Set(getChildIds(id));
    setNotes((prev) => prev.map((n) => (ids.has(n.id) ? { ...n, trashed: true, trashedAt: new Date().toISOString() } : n)));
  };

  const deleteNoteForever: AppDataValue['deleteNoteForever'] = (id) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  // ---------------------------------------------------------------------
  // Calendar events
  // ---------------------------------------------------------------------
  const addEvent = (input: NewEventInput): CalendarEvent => {
    const event: CalendarEvent = {
      id: makeId('evt'),
      title: input.title,
      description: input.description,
      date: input.date,
      startTime: input.startTime,
      endTime: input.endTime,
      allDay: input.allDay ?? false,
      color: input.color ?? 'var(--accent)',
      reminderMinutes: input.reminderMinutes ?? null,
      projectId: input.projectId ?? null,
      taskId: input.taskId ?? null,
      noteId: input.noteId ?? null,
      createdAt: new Date().toISOString(),
    };
    setEvents((prev) => [...prev, event]);
    return event;
  };

  const updateEvent: AppDataValue['updateEvent'] = (id, patch) => {
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };

  const deleteEvent: AppDataValue['deleteEvent'] = (id) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
  };

  // ---------------------------------------------------------------------
  // Goals
  // ---------------------------------------------------------------------
  const addGoal = (input: NewGoalInput): Goal => {
    const today = todayISO();
    const goal: Goal = {
      id: makeId('goal'),
      title: input.title,
      measurement: input.measurement ?? 'numeric',
      targetValue: input.targetValue,
      currentValue: 0,
      unit: input.unit,
      period: input.period,
      category: input.category,
      projectId: input.projectId ?? null,
      linkedTaskIds: [],
      milestonesAwarded: [],
      archived: false,
      createdAt: new Date().toISOString(),
      periodStart: currentPeriodStart(input.period, today) ?? undefined,
    };
    setGoals((prev) => [goal, ...prev]);
    return goal;
  };

  const updateGoal: AppDataValue['updateGoal'] = (id, patch) => {
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const adjustGoalValue: AppDataValue['adjustGoalValue'] = (id, delta) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== id) return g;
        const nextValue = Math.max(0, Math.min(g.targetValue, parseFloat((g.currentValue + delta).toFixed(2))));
        const pct = g.targetValue > 0 ? (nextValue / g.targetValue) * 100 : 0;
        const newlyHit = GOAL_MILESTONE_THRESHOLDS.filter((t) => pct >= t && !g.milestonesAwarded.includes(t));
        if (newlyHit.length) {
          newlyHit.forEach((t) => {
            grantXp(XP_REWARDS.goalMilestone, 'goal', g.id, `"${g.title}" hedefinde %${t}`);
            pushActivity({
              type: t === 100 ? 'goal_completed' : 'goal_progress',
              message: t === 100 ? `"${g.title}" hedefi tamamlandı` : `"${g.title}" hedefinde %${t}'e ulaşıldı`,
              projectId: g.projectId ?? undefined,
            });
          });
        }
        return { ...g, currentValue: nextValue, milestonesAwarded: [...g.milestonesAwarded, ...newlyHit] };
      })
    );
  };

  const archiveGoal: AppDataValue['archiveGoal'] = (id) => {
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, archived: true } : g)));
  };

  const deleteGoal: AppDataValue['deleteGoal'] = (id) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));
    setTasks((prev) => prev.map((t) => (t.goalId === id ? { ...t, goalId: null } : t)));
  };

  // Roll daily/weekly/monthly goals over to a fresh period on load.
  useEffect(() => {
    const today = todayISO();
    setGoals((prev) => {
      let changed = false;
      const next = prev.map((g) => {
        const expected = currentPeriodStart(g.period, today);
        if (expected && g.periodStart !== expected) {
          changed = true;
          return { ...g, currentValue: 0, periodStart: expected, milestonesAwarded: [] };
        }
        return g;
      });
      return changed ? next : prev;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------------------------------------------------------------------
  // Habits
  // ---------------------------------------------------------------------
  const addHabit = (input: NewHabitInput): Habit => {
    const habit: Habit = {
      id: makeId('habit'),
      title: input.title,
      icon: input.icon,
      color: input.color ?? 'var(--accent)',
      recurrence: input.recurrence ?? 'daily',
      daysOfWeek: input.daysOfWeek,
      history: {},
      streak: 0,
      longestStreak: 0,
      xpReward: input.xpReward ?? XP_REWARDS.habitCompleted,
      projectId: input.projectId ?? null,
      archived: false,
      createdAt: new Date().toISOString(),
    };
    setHabits((prev) => [habit, ...prev]);
    return habit;
  };

  const updateHabit: AppDataValue['updateHabit'] = (id, patch) => {
    setHabits((prev) => prev.map((h) => (h.id === id ? { ...h, ...patch } : h)));
  };

  const toggleHabitToday: AppDataValue['toggleHabitToday'] = (id) => {
    const habit = habits.find((h) => h.id === id);
    if (!habit) return;
    const today = todayISO();
    const wasComplete = !!habit.history[today];
    const nextHistory = { ...habit.history, [today]: !wasComplete };
    const { streak, longestStreak } = computeStreak({ ...habit, history: nextHistory });
    setHabits((prev) => prev.map((h) => (h.id === id ? { ...h, history: nextHistory, streak, longestStreak } : h)));

    if (!wasComplete) {
      grantXp(habit.xpReward, 'habit', habit.id, `Alışkanlık tamamlandı: "${habit.title}"`);
      pushActivity({ type: 'habit_completed', message: `"${habit.title}" tamamlandı`, projectId: habit.projectId ?? undefined });
    } else {
      grantXp(-habit.xpReward, 'habit', habit.id, `Alışkanlık geri alındı: "${habit.title}"`);
    }
  };

  const archiveHabit: AppDataValue['archiveHabit'] = (id) => {
    setHabits((prev) => prev.map((h) => (h.id === id ? { ...h, archived: true } : h)));
  };

  const deleteHabit: AppDataValue['deleteHabit'] = (id) => {
    setHabits((prev) => prev.filter((h) => h.id !== id));
  };

  // ---------------------------------------------------------------------
  // Achievements: recomputed reactively from a live snapshot — never
  // hand-triggered, so there's no path that can miss an unlock.
  // ---------------------------------------------------------------------
  useEffect(() => {
    const snapshot: AchievementSnapshot = {
      tasksCompleted: tasks.filter((t) => t.status === 'done').length,
      notesCreated: notes.filter((n) => !n.trashed).length,
      projectsCreated: projects.length,
      habitCompletions: habits.reduce((sum, h) => sum + Object.values(h.history).filter(Boolean).length, 0),
      goalsCompleted: goals.filter((g) => g.currentValue >= g.targetValue && g.targetValue > 0).length,
      streak: stats.streak,
      longestStreak: stats.longestStreak,
      totalXp: stats.totalXp,
      focusSessions: xpTransactions.filter((t) => t.source === 'focus').length,
    };
    const unlockedIds = new Set(achievements.map((a) => a.id));
    const newlyUnlocked = ACHIEVEMENTS.filter((def) => !unlockedIds.has(def.id) && def.check(snapshot));
    if (newlyUnlocked.length === 0) return;
    setAchievements((prev) => [...prev, ...newlyUnlocked.map((def) => ({ id: def.id, unlockedAt: new Date().toISOString() }))]);
    newlyUnlocked.forEach((def) => pushActivity({ type: 'achievement_unlocked', message: `Başarım kazanıldı: "${def.title}"` }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, notes, projects, habits, goals, stats.streak, stats.longestStreak, stats.totalXp, xpTransactions]);

  const exportData = (): AppDataSnapshot => ({
    stats,
    notes,
    tasks,
    events,
    goals,
    projects,
    habits,
    xpTransactions,
    achievements,
    activityLog,
  });

  const importData: AppDataValue['importData'] = (data) => {
    setStats(data.stats);
    setNotes(data.notes);
    setTasks(data.tasks);
    setEvents(data.events);
    setGoals(data.goals);
    setProjects(data.projects);
    setHabits(data.habits);
    setXpTransactions(data.xpTransactions);
    setAchievements(data.achievements);
    setActivityLog(data.activityLog);
  };

  const value: AppDataValue = {
    stats,
    setStats,
    notes,
    tasks,
    events,
    goals,
    projects,
    habits,
    xpTransactions,
    achievements,
    activityLog,
    addProject,
    updateProject,
    archiveProject,
    restoreProject,
    deleteProject,
    getProjectComputed,
    addTask,
    updateTask,
    setTaskStatus,
    deleteTask,
    addNote,
    updateNote,
    toggleFavoriteNote,
    archiveNote,
    restoreNote,
    trashNote,
    deleteNoteForever,
    addEvent,
    updateEvent,
    deleteEvent,
    addGoal,
    updateGoal,
    adjustGoalValue,
    archiveGoal,
    deleteGoal,
    addHabit,
    updateHabit,
    toggleHabitToday,
    archiveHabit,
    deleteHabit,
    grantXp,
    logFocusSession,
    exportData,
    importData,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}
