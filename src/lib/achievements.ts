// Achievement definitions live entirely here — data, not persisted state.
// AppDataContext persists only which ids are unlocked (+ when); whether a
// given id *should* be unlocked is always recomputed from a live snapshot
// of the user's data, so there is exactly one source of truth per stat.

export interface AchievementSnapshot {
  tasksCompleted: number;
  notesCreated: number;
  projectsCreated: number;
  habitCompletions: number;
  goalsCompleted: number;
  streak: number;
  longestStreak: number;
  totalXp: number;
  focusSessions: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string; // emoji, kept subtle — no cartoonish badge art
  check: (s: AchievementSnapshot) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-quest',
    title: 'İlk Görev',
    description: 'İlk görevini tamamla.',
    icon: '✓',
    check: (s) => s.tasksCompleted >= 1,
  },
  {
    id: 'first-note',
    title: 'İlk Not',
    description: 'İlk notunu oluştur.',
    icon: '✎',
    check: (s) => s.notesCreated >= 1,
  },
  {
    id: 'streak-7',
    title: '7 Günlük Seri',
    description: '7 gün üst üste aktif ol.',
    icon: '⚡',
    check: (s) => s.longestStreak >= 7,
  },
  {
    id: 'streak-30',
    title: '30 Günlük Seri',
    description: '30 gün üst üste aktif ol.',
    icon: '⚡',
    check: (s) => s.longestStreak >= 30,
  },
  {
    id: 'streak-100',
    title: '100 Günlük Seri',
    description: '100 gün üst üste aktif ol.',
    icon: '⚡',
    check: (s) => s.longestStreak >= 100,
  },
  {
    id: 'tasks-100',
    title: '100 Görev',
    description: '100 görev tamamla.',
    icon: '◆',
    check: (s) => s.tasksCompleted >= 100,
  },
  {
    id: 'xp-1000',
    title: '1000 XP',
    description: 'Toplamda 1.000 XP kazan.',
    icon: '★',
    check: (s) => s.totalXp >= 1000,
  },
  {
    id: 'projects-10',
    title: '10 Proje',
    description: '10 proje oluştur.',
    icon: '▣',
    check: (s) => s.projectsCreated >= 10,
  },
  {
    id: 'bookworm',
    title: 'Kitap Kurdu',
    description: '20 not oluştur.',
    icon: '📖',
    check: (s) => s.notesCreated >= 20,
  },
  {
    id: 'deep-worker',
    title: 'Derin Çalışan',
    description: '10 odak seansı kaydet.',
    icon: '◐',
    check: (s) => s.focusSessions >= 10,
  },
  {
    id: 'habit-forming',
    title: 'Alışkanlık Ustası',
    description: 'Bir alışkanlığı 30 kez tamamla.',
    icon: '↻',
    check: (s) => s.habitCompletions >= 30,
  },
  {
    id: 'goal-getter',
    title: 'Hedef Avcısı',
    description: '10 hedef tamamla.',
    icon: '◎',
    check: (s) => s.goalsCompleted >= 10,
  },
];
