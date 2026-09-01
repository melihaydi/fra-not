import { createContext } from 'react';
import type {
  AchievementUnlock,
  ActivityLogEntry,
  CalendarEvent,
  Goal,
  Habit,
  Note,
  Project,
  Task,
  TaskPriority,
  TaskStatus,
  UserStats,
  XPSource,
  XPTransaction,
} from '../types';

export interface NewTaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string;
  startDate?: string;
  time?: string;
  projectId?: string | null;
  noteId?: string | null;
  goalId?: string | null;
  tags?: string[];
  isQuest?: boolean;
  xpReward?: number;
}

export interface NewProjectInput {
  name: string;
  description?: string;
  icon?: string;
  color?: string;
}

export interface NewEventInput {
  title: string;
  description?: string;
  date: string;
  startTime?: string;
  endTime?: string;
  allDay?: boolean;
  color?: string;
  projectId?: string | null;
  taskId?: string | null;
  noteId?: string | null;
  reminderMinutes?: number | null;
}

export interface NewGoalInput {
  title: string;
  measurement?: Goal['measurement'];
  targetValue: number;
  unit: string;
  period: Goal['period'];
  category: string;
  projectId?: string | null;
}

export interface NewHabitInput {
  title: string;
  icon?: string;
  color?: string;
  recurrence?: Habit['recurrence'];
  daysOfWeek?: number[];
  xpReward?: number;
  projectId?: string | null;
}

export interface ProjectComputed {
  project: Project;
  tasks: Task[];
  notes: Note[];
  events: CalendarEvent[];
  goals: Goal[];
  taskCompletion: number; // 0-100
  xpEarned: number;
  upcomingDeadlines: Task[];
}

export interface AppDataValue {
  stats: UserStats;
  setStats: React.Dispatch<React.SetStateAction<UserStats>>;
  notes: Note[];
  tasks: Task[];
  events: CalendarEvent[];
  goals: Goal[];
  projects: Project[];
  habits: Habit[];
  xpTransactions: XPTransaction[];
  achievements: AchievementUnlock[];
  activityLog: ActivityLogEntry[];

  // projects
  addProject: (input: NewProjectInput) => Project;
  updateProject: (id: string, patch: Partial<Project>) => void;
  archiveProject: (id: string) => void;
  restoreProject: (id: string) => void;
  deleteProject: (id: string) => void;
  getProjectComputed: (id: string) => ProjectComputed | null;

  // tasks
  addTask: (input: NewTaskInput) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  setTaskStatus: (id: string, status: TaskStatus) => void;
  deleteTask: (id: string) => void;

  // notes
  addNote: (parentId?: string | null, projectId?: string | null) => Note;
  updateNote: (id: string, patch: Partial<Note>) => void;
  toggleFavoriteNote: (id: string) => void;
  archiveNote: (id: string) => void;
  restoreNote: (id: string) => void;
  trashNote: (id: string) => void;
  deleteNoteForever: (id: string) => void;

  // events
  addEvent: (input: NewEventInput) => CalendarEvent;
  updateEvent: (id: string, patch: Partial<CalendarEvent>) => void;
  deleteEvent: (id: string) => void;

  // goals
  addGoal: (input: NewGoalInput) => Goal;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  adjustGoalValue: (id: string, delta: number) => void;
  archiveGoal: (id: string) => void;
  deleteGoal: (id: string) => void;

  // habits
  addHabit: (input: NewHabitInput) => Habit;
  updateHabit: (id: string, patch: Partial<Habit>) => void;
  toggleHabitToday: (id: string) => void;
  archiveHabit: (id: string) => void;
  deleteHabit: (id: string) => void;

  // xp / focus
  grantXp: (amount: number, source: XPSource, sourceId: string | undefined, reason: string) => void;
  logFocusSession: (minutes: number) => void;

  // data portability
  exportData: () => AppDataSnapshot;
  importData: (data: AppDataSnapshot) => void;
}

export interface AppDataSnapshot {
  stats: UserStats;
  notes: Note[];
  tasks: Task[];
  events: CalendarEvent[];
  goals: Goal[];
  projects: Project[];
  habits: Habit[];
  xpTransactions: XPTransaction[];
  achievements: AchievementUnlock[];
  activityLog: ActivityLogEntry[];
}

export const AppDataContext = createContext<AppDataValue | null>(null);
