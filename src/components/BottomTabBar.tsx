import React from 'react';
import { BookOpen, Sword, Calendar, Target } from 'lucide-react';

interface BottomTabBarProps {
  currentView: string;
  setCurrentView: (view: string) => void;
}

const tabs = [
  { id: 'notes', label: 'Notlar', icon: BookOpen },
  { id: 'quests', label: 'Quest', icon: Sword },
  { id: 'agenda', label: 'Ajanda', icon: Calendar },
  { id: 'goals', label: 'Hedefler', icon: Target },
];

export const BottomTabBar: React.FC<BottomTabBarProps> = ({ currentView, setCurrentView }) => {
  return (
    <nav className="bottom-tab-bar">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = currentView === tab.id;
        return (
          <button
            key={tab.id}
            className={`tab-btn ${isActive ? 'active' : ''}`}
            onClick={() => setCurrentView(tab.id)}
          >
            <Icon size={22} strokeWidth={isActive ? 2.4 : 2} />
            <span className="tab-label">{tab.label}</span>
          </button>
        );
      })}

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
          border-radius: 10px;
          color: var(--text-muted);
          cursor: pointer;
          transition: color 0.2s ease;
        }

        .tab-btn.active {
          color: var(--accent);
        }

        .tab-label {
          font-size: 10.5px;
          font-weight: 600;
        }
      `}</style>
    </nav>
  );
};
