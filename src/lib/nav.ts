import {
  Sun as SunIcon,
  BookOpen,
  CheckSquare,
  Calendar,
  FolderKanban,
  Target,
  Repeat,
  BarChart3,
  Archive,
  Trash2,
  Settings as SettingsIcon,
} from 'lucide-react';
import type { ComponentType } from 'react';
import type { ViewKey } from '../store/navigation-context';

export interface NavItem {
  id: ViewKey;
  label: string;
  icon: ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
}

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  { label: 'Ana Sayfa', items: [{ id: 'today', label: 'Bugün', icon: SunIcon }] },
  {
    label: 'Çalışma Alanı',
    items: [
      { id: 'notes', label: 'Notlar', icon: BookOpen },
      { id: 'tasks', label: 'Görevler', icon: CheckSquare },
      { id: 'calendar', label: 'Takvim', icon: Calendar },
      { id: 'projects', label: 'Projeler', icon: FolderKanban },
    ],
  },
  {
    label: 'İlerleme',
    items: [
      { id: 'goals', label: 'Hedefler', icon: Target },
      { id: 'habits', label: 'Alışkanlıklar', icon: Repeat },
      { id: 'statistics', label: 'İstatistikler', icon: BarChart3 },
    ],
  },
  {
    label: 'Sistem',
    items: [
      { id: 'archive', label: 'Arşiv', icon: Archive },
      { id: 'trash', label: 'Çöp Kutusu', icon: Trash2 },
      { id: 'settings', label: 'Ayarlar', icon: SettingsIcon },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

// Bottom tab bar (mobile) shows the 4 highest-frequency destinations plus
// a "More" sheet for everything else — a 10-item flat tab bar doesn't fit
// a phone width and would defeat "extremely clear active state".
export const MOBILE_PRIMARY_VIEWS: ViewKey[] = ['today', 'tasks', 'calendar', 'notes'];
