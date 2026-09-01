import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  FileText,
  CheckSquare,
  FolderKanban,
  CalendarDays,
  Target,
  Repeat,
  Sun,
  Moon,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import { useAppData } from '../store/useAppData';
import { useNavigation } from '../store/useNavigation';

interface ResultItem {
  id: string;
  group: string;
  label: string;
  meta?: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

// Rendered only while open (see App.tsx), so every open is a fresh mount
// with reset query/selection state — no need to imperatively reset state
// in an effect.
export const CommandPalette: React.FC = () => {
  const { closeCommandPalette, navigate, openQuickAdd, theme, setTheme } = useNavigation();
  const { notes, tasks, projects, events, goals, habits } = useAppData();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const close = () => closeCommandPalette();

  const results = useMemo<ResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    const items: ResultItem[] = [];

    const actions: ResultItem[] = [
      { id: 'a-new-task', group: 'Eylemler', label: 'Yeni Görev', icon: <Plus size={15} />, onSelect: () => { openQuickAdd('task'); close(); } },
      { id: 'a-new-note', group: 'Eylemler', label: 'Yeni Not', icon: <Plus size={15} />, onSelect: () => { openQuickAdd('note'); close(); } },
      { id: 'a-new-project', group: 'Eylemler', label: 'Yeni Proje', icon: <Plus size={15} />, onSelect: () => { openQuickAdd('project'); close(); } },
      { id: 'a-new-event', group: 'Eylemler', label: 'Yeni Etkinlik', icon: <Plus size={15} />, onSelect: () => { openQuickAdd('event'); close(); } },
      { id: 'a-new-goal', group: 'Eylemler', label: 'Yeni Hedef', icon: <Plus size={15} />, onSelect: () => { openQuickAdd('goal'); close(); } },
      { id: 'a-new-habit', group: 'Eylemler', label: 'Yeni Alışkanlık', icon: <Plus size={15} />, onSelect: () => { openQuickAdd('habit'); close(); } },
      { id: 'a-today', group: 'Eylemler', label: 'Bugüne Git', icon: <Sun size={15} />, onSelect: () => { navigate('today'); close(); } },
      { id: 'a-calendar', group: 'Eylemler', label: 'Takvimi Aç', icon: <CalendarDays size={15} />, onSelect: () => { navigate('calendar'); close(); } },
      { id: 'a-tasks', group: 'Eylemler', label: 'Görevleri Aç', icon: <CheckSquare size={15} />, onSelect: () => { navigate('tasks'); close(); } },
      { id: 'a-notes', group: 'Eylemler', label: 'Notları Aç', icon: <FileText size={15} />, onSelect: () => { navigate('notes'); close(); } },
      { id: 'a-settings', group: 'Eylemler', label: 'Ayarları Aç', icon: <SlidersHorizontal size={15} />, onSelect: () => { navigate('settings'); close(); } },
      {
        id: 'a-theme',
        group: 'Eylemler',
        label: theme === 'dark' ? 'Açık Temaya Geç' : 'Koyu Temaya Geç',
        icon: theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />,
        onSelect: () => { setTheme(theme === 'dark' ? 'light' : 'dark'); close(); },
      },
    ];

    if (!q) {
      items.push(...actions.slice(0, 6));
    } else {
      items.push(...actions.filter((a) => a.label.toLowerCase().includes(q)));

      notes
        .filter((n) => !n.trashed && (n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)))
        .slice(0, 5)
        .forEach((n) =>
          items.push({ id: `note-${n.id}`, group: 'Notlar', label: n.title || 'Başlıksız', icon: <FileText size={15} />, onSelect: () => { navigate('notes', { noteId: n.id }); close(); } })
        );

      tasks
        .filter((t) => t.title.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((t) =>
          items.push({ id: `task-${t.id}`, group: 'Görevler', label: t.title, meta: t.status, icon: <CheckSquare size={15} />, onSelect: () => { navigate('tasks', { taskId: t.id }); close(); } })
        );

      projects
        .filter((p) => p.name.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((p) =>
          items.push({ id: `proj-${p.id}`, group: 'Projeler', label: p.name, icon: <FolderKanban size={15} />, onSelect: () => { navigate('projects', { projectId: p.id }); close(); } })
        );

      events
        .filter((e) => e.title.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((e) =>
          items.push({ id: `evt-${e.id}`, group: 'Takvim', label: e.title, meta: e.date, icon: <CalendarDays size={15} />, onSelect: () => { navigate('calendar'); close(); } })
        );

      goals
        .filter((g) => g.title.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((g) =>
          items.push({ id: `goal-${g.id}`, group: 'Hedefler', label: g.title, icon: <Target size={15} />, onSelect: () => { navigate('goals'); close(); } })
        );

      habits
        .filter((h) => h.title.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((h) =>
          items.push({ id: `habit-${h.id}`, group: 'Alışkanlıklar', label: h.title, icon: <Repeat size={15} />, onSelect: () => { navigate('habits'); close(); } })
        );
    }

    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, notes, tasks, projects, events, goals, habits, theme]);

  const grouped = useMemo(() => {
    const map = new Map<string, ResultItem[]>();
    results.forEach((r) => {
      if (!map.has(r.group)) map.set(r.group, []);
      map.get(r.group)!.push(r);
    });
    return map;
  }, [results]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      results[activeIndex]?.onSelect();
    } else if (e.key === 'Escape') {
      close();
    }
  };

  let runningIndex = -1;

  return createPortal(
    <div className="cmdk-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="cmdk-panel fade-in" role="dialog" aria-modal="true" aria-label="Komut Paleti">
        <div className="cmdk-input-row">
          <Search size={16} className="cmdk-search-icon" />
          <input
            ref={inputRef}
            className="cmdk-input"
            placeholder="Ara veya bir komut yaz..."
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActiveIndex(0); }}
            onKeyDown={handleKeyDown}
          />
          <kbd>Esc</kbd>
        </div>

        <div className="cmdk-results">
          {results.length === 0 && <div className="cmdk-empty">Sonuç bulunamadı.</div>}
          {[...grouped.entries()].map(([group, items]) => (
            <div key={group} className="cmdk-group">
              <div className="cmdk-group-label">{group}</div>
              {items.map((item) => {
                runningIndex += 1;
                const idx = runningIndex;
                return (
                  <button
                    key={item.id}
                    className={`cmdk-item ${idx === activeIndex ? 'active' : ''}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={item.onSelect}
                  >
                    <span className="cmdk-item-icon">{item.icon}</span>
                    <span className="cmdk-item-label">{item.label}</span>
                    {item.meta && <span className="cmdk-item-meta">{item.meta}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="cmdk-footer">
          <span><kbd>↑</kbd><kbd>↓</kbd> gezin</span>
          <span><kbd>↵</kbd> seç</span>
          <span><kbd>Esc</kbd> kapat</span>
        </div>
      </div>

      <style>{`
        .cmdk-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.6);
          backdrop-filter: blur(4px);
          z-index: 3000;
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding-top: 12vh;
        }

        .cmdk-panel {
          width: 560px;
          max-width: calc(100vw - 32px);
          max-height: 60vh;
          background: var(--bg-sidebar);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow);
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .cmdk-input-row {
          display: flex;
          align-items: center;
          gap: var(--space-3);
          padding: var(--space-4);
          border-bottom: 1px solid var(--border);
        }

        .cmdk-search-icon { color: var(--text-muted); flex-shrink: 0; }

        .cmdk-input {
          flex: 1;
          background: transparent;
          border: none;
          padding: 0;
          font-size: 15px;
          color: var(--text-primary);
        }
        .cmdk-input:focus { border: none; }

        .cmdk-results { flex: 1; overflow-y: auto; padding: var(--space-2); }

        .cmdk-empty { padding: var(--space-5); text-align: center; color: var(--text-muted); font-size: 13px; }

        .cmdk-group { margin-bottom: var(--space-2); }
        .cmdk-group-label {
          font-size: 10.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.6px;
          color: var(--text-muted);
          padding: 6px 10px;
        }

        .cmdk-item {
          width: 100%;
          display: flex;
          align-items: center;
          gap: var(--space-3);
          padding: 9px 10px;
          border-radius: var(--radius-sm);
          border: none;
          background: transparent;
          color: var(--text-primary);
          font-size: 13px;
          cursor: pointer;
          text-align: left;
        }
        .cmdk-item.active { background: var(--accent-bg); color: var(--accent-light); }
        .cmdk-item-icon { display: flex; color: inherit; opacity: 0.85; flex-shrink: 0; }
        .cmdk-item-label { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .cmdk-item-meta { font-size: 11px; color: var(--text-muted); flex-shrink: 0; }

        .cmdk-footer {
          display: flex;
          gap: var(--space-4);
          padding: 8px var(--space-4);
          border-top: 1px solid var(--border);
          font-size: 11px;
          color: var(--text-muted);
        }
        .cmdk-footer span { display: flex; align-items: center; gap: 4px; }

        @media (max-width: 640px) {
          .cmdk-backdrop { padding-top: 8vh; }
        }
      `}</style>
    </div>,
    document.body
  );
};
