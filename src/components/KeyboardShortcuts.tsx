import { useEffect } from 'react';
import { useNavigation } from '../store/useNavigation';

// Central global shortcut handler — every keybinding in the app is wired
// here, once, instead of scattered per-component listeners.
export function useGlobalKeyboardShortcuts() {
  const { openCommandPalette, closeCommandPalette, commandPaletteOpen, openQuickAdd, closeQuickAdd, quickAdd } = useNavigation();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) {
        if (e.key === 'Escape') {
          if (commandPaletteOpen) closeCommandPalette();
          else if (quickAdd) closeQuickAdd();
        }
        return;
      }

      if (e.key.toLowerCase() === 'k' || (e.key.toLowerCase() === 'p' && !e.shiftKey)) {
        e.preventDefault();
        openCommandPalette();
        return;
      }

      if (e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        openQuickAdd('task');
        return;
      }

      if (e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        openQuickAdd('event');
        return;
      }

      if (!e.shiftKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        openQuickAdd('note');
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [openCommandPalette, closeCommandPalette, commandPaletteOpen, openQuickAdd, closeQuickAdd, quickAdd]);
}
