import React from 'react';
import { createPortal } from 'react-dom';
import { MoreHorizontal } from 'lucide-react';
import { useNavigation } from '../store/useNavigation';
import { ALL_NAV_ITEMS, MOBILE_PRIMARY_VIEWS, NAV_GROUPS } from '../lib/nav';
import type { ViewKey } from '../store/navigation-context';

export const BottomTabBar: React.FC = () => {
  const { view, navigate } = useNavigation();
  const [moreOpen, setMoreOpen] = React.useState(false);

  const primaryTabs = MOBILE_PRIMARY_VIEWS.map((id) => ALL_NAV_ITEMS.find((i) => i.id === id)!);
  const isMoreActive = !MOBILE_PRIMARY_VIEWS.includes(view);

  const goTo = (id: ViewKey) => {
    navigate(id);
    setMoreOpen(false);
  };

  return (
    <>
      <nav className="bottom-tab-bar">
        {primaryTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = view === tab.id;
          return (
            <button key={tab.id} className={`tab-btn ${isActive ? 'active' : ''}`} onClick={() => goTo(tab.id)} aria-current={isActive ? 'page' : undefined}>
              <Icon size={22} strokeWidth={isActive ? 2.4 : 2} />
              <span className="tab-label">{tab.label}</span>
            </button>
          );
        })}
        <button className={`tab-btn ${isMoreActive ? 'active' : ''}`} onClick={() => setMoreOpen(true)}>
          <MoreHorizontal size={22} strokeWidth={isMoreActive ? 2.4 : 2} />
          <span className="tab-label">Diğer</span>
        </button>
      </nav>

      {moreOpen &&
        createPortal(
          <div className="more-sheet-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setMoreOpen(false); }}>
            <div className="more-sheet fade-in">
              <div className="more-sheet-handle" />
              {NAV_GROUPS.map((group) => (
                <div className="more-sheet-group" key={group.label}>
                  <span className="more-sheet-label">{group.label}</span>
                  <div className="more-sheet-grid">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = view === item.id;
                      return (
                        <button key={item.id} className={`more-sheet-item ${isActive ? 'active' : ''}`} onClick={() => goTo(item.id)}>
                          <Icon size={18} />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>,
          document.body
        )}

      <style>{`
        .bottom-tab-bar {
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 500;
          display: flex;
          background: var(--bg-sidebar);
          border-top: 1px solid var(--border);
          padding: 6px 4px calc(6px + env(safe-area-inset-bottom, 0px));
        }

        .tab-btn {
          flex: 1;
          background: transparent;
          border: none;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 3px;
          padding: 6px 2px;
          border-radius: var(--radius-md);
          color: var(--text-muted);
          cursor: pointer;
          transition: color 0.2s ease;
        }
        .tab-btn.active { color: var(--accent); }
        .tab-label { font-size: 10.5px; font-weight: 600; }

        .more-sheet-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          z-index: 2000;
          display: flex;
          align-items: flex-end;
        }

        .more-sheet {
          width: 100%;
          background: var(--bg-sidebar);
          border-top: 1px solid var(--border);
          border-radius: 20px 20px 0 0;
          padding: 10px 16px calc(20px + env(safe-area-inset-bottom, 0px));
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
          max-height: 70vh;
          overflow-y: auto;
        }

        .more-sheet-handle {
          width: 36px;
          height: 4px;
          border-radius: 2px;
          background: var(--border);
          margin: 4px auto 6px;
        }

        .more-sheet-label {
          font-size: 10.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.6px;
          color: var(--text-muted);
          display: block;
          margin-bottom: 8px;
        }

        .more-sheet-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 8px;
        }

        .more-sheet-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          padding: 12px 4px;
          border-radius: var(--radius-md);
          border: 1px solid var(--border);
          background: var(--bg-card);
          color: var(--text-secondary);
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
        }
        .more-sheet-item.active { color: var(--accent-light); border-color: var(--border-hover); background: var(--accent-bg); }
      `}</style>
    </>
  );
};
