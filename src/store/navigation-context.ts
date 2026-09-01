import { createContext } from 'react';

// UI state — kept deliberately separate from AppDataContext's server
// (entity) state, per the "separate server state from UI state" principle:
// nothing in here is persisted or synced, it's just "where is the user
// right now and what's open".

export type ViewKey =
  | 'today'
  | 'notes'
  | 'tasks'
  | 'calendar'
  | 'projects'
  | 'goals'
  | 'habits'
  | 'statistics'
  | 'archive'
  | 'trash'
  | 'settings';

export interface RouteParams {
  projectId?: string;
  noteId?: string;
  taskId?: string;
}

export type QuickAddKind = 'task' | 'note' | 'event' | 'goal' | 'habit' | 'project';

export interface NavigationValue {
  view: ViewKey;
  params: RouteParams;
  navigate: (view: ViewKey, params?: RouteParams) => void;

  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;

  commandPaletteOpen: boolean;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;

  quickAdd: QuickAddKind | null;
  openQuickAdd: (kind: QuickAddKind) => void;
  closeQuickAdd: () => void;

  theme: 'dark' | 'light';
  setTheme: (t: 'dark' | 'light') => void;

  notificationsEnabled: boolean;
  setNotificationsEnabled: (v: boolean) => void;
}

export const NavigationContext = createContext<NavigationValue | null>(null);
