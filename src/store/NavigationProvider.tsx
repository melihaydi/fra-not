import { useEffect, useState, type ReactNode } from 'react';
import { NavigationContext, type QuickAddKind, type RouteParams, type ViewKey } from './navigation-context';
import { useLocalStorage } from '../hooks/useLocalStorage';

export function NavigationProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<ViewKey>('today');
  const [params, setParams] = useState<RouteParams>({});
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [quickAdd, setQuickAdd] = useState<QuickAddKind | null>(null);
  const [theme, setTheme] = useLocalStorage<'dark' | 'light'>('fvt-theme', 'dark');
  const [notificationsEnabled, setNotificationsEnabled] = useLocalStorage<boolean>('fvt-notifications-enabled', true);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const navigate = (nextView: ViewKey, nextParams: RouteParams = {}) => {
    setView(nextView);
    setParams(nextParams);
  };

  return (
    <NavigationContext.Provider
      value={{
        view,
        params,
        navigate,
        sidebarCollapsed,
        setSidebarCollapsed,
        commandPaletteOpen,
        openCommandPalette: () => setCommandPaletteOpen(true),
        closeCommandPalette: () => setCommandPaletteOpen(false),
        quickAdd,
        openQuickAdd: (kind) => setQuickAdd(kind),
        closeQuickAdd: () => setQuickAdd(null),
        theme,
        setTheme,
        notificationsEnabled,
        setNotificationsEnabled,
      }}
    >
      {children}
    </NavigationContext.Provider>
  );
}
