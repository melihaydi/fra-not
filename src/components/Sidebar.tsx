import React from 'react';
import {
  Sun as SunIcon,
  Moon,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Search,
  Plus,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { useAppData } from '../store/useAppData';
import { useNavigation } from '../store/useNavigation';
import { NAV_GROUPS } from '../lib/nav';
import { xpProgressPercent } from '../lib/xp';
import { todayISO } from '../lib/date';

interface SidebarProps {
  isGuest: boolean;
  onRequestLogin: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isGuest, onRequestLogin }) => {
  const { user, signOut } = useAuth();
  const { stats, setStats, events } = useAppData();
  const { view, navigate, sidebarCollapsed, setSidebarCollapsed, openCommandPalette, openQuickAdd, theme, setTheme } = useNavigation();
  const isCollapsed = sidebarCollapsed;
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isEditingName, setIsEditingName] = React.useState(false);
  const [tempName, setTempName] = React.useState(stats.username || '');

  const handleNameClick = () => {
    setTempName(stats.username || '');
    setIsEditingName(true);
  };

  const handleNameSave = () => {
    const trimmed = tempName.trim();
    if (trimmed) setStats((prev) => ({ ...prev, username: trimmed }));
    setIsEditingName(false);
  };

  const handleNameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleNameSave();
    else if (e.key === 'Escape') setIsEditingName(false);
  };

  const triggerPhotoUpload = () => fileInputRef.current?.click();

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("Lütfen 2MB'dan küçük bir fotoğraf seçin.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setStats((prev) => ({ ...prev, avatarUrl: reader.result as string }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  const today = new Date();
  const formattedDate = today.toLocaleDateString('tr-TR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const xpPercentage = xpProgressPercent(stats);

  const todayStr = todayISO();
  const upcomingEvents = events
    .filter((event) => event.date >= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);

  return (
    <aside className="sidebar" style={{ width: isCollapsed ? '68px' : 'var(--sidebar-width)' }}>
      <div className="sidebar-header">
        {!isCollapsed && (
          <div className="logo-section">
            <img src="./favicon.svg" alt="Fra-NOT" className="logo-img" />
            <span className="logo-text">Fra-NOT</span>
          </div>
        )}
        <button className="collapse-btn" onClick={() => setSidebarCollapsed(!isCollapsed)} title={isCollapsed ? 'Genişlet' : 'Daralt'}>
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      <input type="file" ref={fileInputRef} onChange={handlePhotoChange} accept="image/*" style={{ display: 'none' }} />

      <div className="sidebar-quick-actions">
        <button className="search-trigger" onClick={openCommandPalette} title="Ara (Ctrl/Cmd+K)">
          <Search size={15} />
          {!isCollapsed && <span>Ara</span>}
          {!isCollapsed && <kbd className="search-kbd">⌘K</kbd>}
        </button>
        <button className="quick-add-trigger" onClick={() => openQuickAdd('task')} title="Hızlı Ekle">
          <Plus size={16} />
        </button>
      </div>

      <div className="stats-box glass-panel">
        {isCollapsed ? (
          <div className="stats-box-collapsed">
            <div className="user-avatar" onClick={triggerPhotoUpload} title="Profil Fotoğrafı Yükle" style={{ width: '30px', height: '30px' }}>
              {stats.avatarUrl ? <img src={stats.avatarUrl} alt="Avatar" className="avatar-img" /> : <span className="avatar-letter" style={{ fontSize: '12px' }}>{(stats.username || 'G').charAt(0).toUpperCase()}</span>}
            </div>
            <span className="stats-badge-lvl">Lv{stats.level}</span>
          </div>
        ) : (
          <div className="stats-box-expanded">
            <div className="user-profile-header">
              <div className="user-avatar" onClick={triggerPhotoUpload} title="Profil Fotoğrafı Yükle">
                {stats.avatarUrl ? <img src={stats.avatarUrl} alt="Avatar" className="avatar-img" /> : <span className="avatar-letter">{(stats.username || 'G').charAt(0).toUpperCase()}</span>}
              </div>
              <div className="user-meta">
                {isEditingName ? (
                  <input type="text" className="user-name-input" value={tempName} onChange={(e) => setTempName(e.target.value)} onBlur={handleNameSave} onKeyDown={handleNameKeyDown} maxLength={20} autoFocus />
                ) : (
                  <span className="user-name" onClick={handleNameClick} title="İsmi Değiştir (Tıkla)">
                    {stats.username || 'Gezgin'}
                  </span>
                )}
                <span className="user-title">Seviye {stats.level} · {stats.streak} gün seri</span>
              </div>
              {user && (
                <button className="sign-out-btn" onClick={signOut} title={`Çıkış Yap (${user.email})`}>
                  <LogOut size={14} />
                </button>
              )}
              {isGuest && (
                <button className="sign-out-btn login-prompt-btn" onClick={onRequestLogin} title="Senkronizasyon için giriş yap">
                  Giriş Yap
                </button>
              )}
            </div>

            <div className="xp-container">
              <div className="xp-bar-label">
                <span>XP: {stats.xp} / {stats.xpToNextLevel}</span>
                <span>{xpPercentage}%</span>
              </div>
              <div className="xp-progress-bg">
                <div className="xp-progress-fill" style={{ width: `${xpPercentage}%` }} />
              </div>
            </div>
          </div>
        )}
      </div>

      <nav className="sidebar-nav" aria-label="Ana gezinme">
        {NAV_GROUPS.map((group) => (
          <div className="nav-group" key={group.label}>
            {!isCollapsed && <div className="nav-group-label">{group.label}</div>}
            <ul>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = view === item.id;
                return (
                  <li key={item.id}>
                    <button className={`nav-link ${isActive ? 'active' : ''}`} onClick={() => navigate(item.id)} title={item.label} aria-current={isActive ? 'page' : undefined}>
                      <Icon size={18} className="nav-icon" />
                      {!isCollapsed && <span className="nav-label">{item.label}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {!isCollapsed && upcomingEvents.length > 0 && (
        <div className="upcoming-events-sidebar">
          <h4 className="section-title">Yaklaşan Etkinlikler</h4>
          <div className="event-list-mini">
            {upcomingEvents.map((event) => (
              <div key={event.id} className="event-item-mini">
                <div className="event-marker" style={{ backgroundColor: event.color || 'var(--accent)' }} />
                <div className="event-details-mini">
                  <span className="event-title-mini">{event.title}</span>
                  <span className="event-time-mini">
                    {new Date(event.date).toLocaleDateString('tr-TR', { month: 'short', day: 'numeric' })}
                    {event.startTime ? ` • ${event.startTime}` : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="sidebar-footer">
        {!isCollapsed && (
          <div className="date-display">
            <span className="date-label">BUGÜN</span>
            <span className="date-value">{formattedDate}</span>
          </div>
        )}
        <button className="theme-toggle-btn" onClick={toggleTheme} title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}>
          {theme === 'dark' ? <SunIcon size={18} /> : <Moon size={18} />}
        </button>
      </div>

      <style>{`
        .sidebar {
          background-color: var(--bg-sidebar);
          border-right: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          padding: var(--space-4);
          height: 100%;
          transition: width 0.25s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.3s ease;
          overflow: hidden;
          flex-shrink: 0;
        }

        .sidebar-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: var(--space-4);
          height: 32px;
        }

        .logo-section { display: flex; align-items: center; gap: var(--space-2); color: var(--text-primary); }
        .logo-img { width: 22px; height: 22px; border-radius: 4px; object-fit: contain; }

        .logo-text {
          font-family: var(--font-display);
          font-weight: 800;
          font-size: 16px;
          white-space: nowrap;
          background: linear-gradient(135deg, var(--text-primary) 30%, var(--accent-light));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .collapse-btn {
          background: transparent;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 6px;
          border-radius: var(--radius-sm);
          transition: background 0.2s;
        }
        .collapse-btn:hover { background: var(--bg-card); color: var(--text-primary); }

        .sidebar-quick-actions {
          display: flex;
          gap: var(--space-2);
          margin-bottom: var(--space-4);
        }

        .search-trigger {
          flex: 1;
          display: flex;
          align-items: center;
          gap: var(--space-2);
          background: var(--bg-card);
          border: 1px solid var(--border);
          color: var(--text-secondary);
          border-radius: var(--radius-md);
          padding: 8px 10px;
          font-size: 12.5px;
          cursor: pointer;
          min-width: 0;
        }
        .search-trigger:hover { border-color: var(--border-hover); color: var(--text-primary); }
        .search-trigger span { flex: 1; text-align: left; }
        .search-kbd { font-size: 9.5px; padding: 0 4px; }

        .quick-add-trigger {
          background: var(--accent);
          color: #fff;
          border: none;
          border-radius: var(--radius-md);
          width: 34px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 0.2s;
        }
        .quick-add-trigger:hover { background: var(--accent-light); }

        .stats-box { padding: 12px; margin-bottom: var(--space-4); border-radius: var(--radius-md); background-color: var(--bg-card); transition: all 0.3s ease; }
        .stats-box-collapsed { display: flex; flex-direction: column; align-items: center; gap: 6px; position: relative; }

        .stats-badge-lvl {
          font-weight: 700;
          font-family: var(--font-display);
          font-size: 10px;
          color: var(--text-secondary);
          background: var(--border);
          padding: 2px 6px;
          border-radius: 10px;
          white-space: nowrap;
        }

        .user-profile-header { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; position: relative; }

        .sign-out-btn {
          margin-left: auto;
          background: transparent;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          padding: 6px;
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .sign-out-btn:hover { background: var(--color-danger-bg); color: var(--color-danger); }

        .login-prompt-btn { width: auto; padding: 5px 10px; font-size: 11px; font-weight: 600; color: var(--accent); }
        .login-prompt-btn:hover { background: var(--accent-bg); color: var(--accent-light); }

        .user-avatar {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--accent) 0%, var(--accent-light) 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-display);
          font-weight: 800;
          font-size: 14px;
          color: white;
          cursor: pointer;
          position: relative;
          overflow: hidden;
          transition: all 0.2s ease;
          border: 2px solid transparent;
          flex-shrink: 0;
        }
        .user-avatar:hover { transform: scale(1.05); border-color: var(--accent); }
        .user-avatar::after {
          content: 'Yükle';
          position: absolute;
          inset: 0;
          background: rgba(0, 0, 0, 0.6);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 9px;
          font-weight: 600;
          color: white;
          opacity: 0;
          transition: opacity 0.2s ease;
        }
        .user-avatar:hover::after { opacity: 1; }
        .avatar-img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; }
        .avatar-letter { font-family: var(--font-display); font-weight: 700; font-size: 16px; color: white; }

        .user-meta { display: flex; flex-direction: column; flex: 1; min-width: 0; }
        .user-name {
          font-weight: 600;
          font-size: 13px;
          color: var(--text-primary);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          cursor: pointer;
          border-bottom: 1px dashed transparent;
        }
        .user-name:hover { color: var(--accent-light); border-bottom-color: var(--accent-light); }
        .user-name-input {
          font-family: var(--font-sans);
          font-weight: 600;
          font-size: 13px;
          color: var(--text-primary);
          background: var(--bg-app);
          border: 1px solid var(--border);
          border-radius: 4px;
          padding: 2px 4px;
          width: 100%;
          outline: none;
        }
        .user-title { font-size: 10.5px; color: var(--text-secondary); margin-top: 1px; }

        .xp-container { display: flex; flex-direction: column; gap: 4px; }
        .xp-bar-label { display: flex; justify-content: space-between; font-size: 10px; font-weight: 600; color: var(--text-secondary); }
        .xp-progress-bg { height: 6px; background-color: var(--border); border-radius: 3px; overflow: hidden; }
        .xp-progress-fill { height: 100%; background: linear-gradient(90deg, var(--accent) 0%, var(--accent-light) 100%); border-radius: 3px; transition: width 0.4s ease; }

        .sidebar-nav { flex: 1; margin-bottom: var(--space-4); overflow-y: auto; display: flex; flex-direction: column; gap: var(--space-3); }
        .nav-group ul { list-style: none; display: flex; flex-direction: column; gap: 2px; }
        .nav-group-label {
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.6px;
          color: var(--text-muted);
          padding: 0 10px;
          margin-bottom: 4px;
        }

        .nav-link {
          width: 100%;
          background: transparent;
          border: none;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 10px;
          border-radius: var(--radius-sm);
          cursor: pointer;
          transition: all 0.15s ease;
          color: var(--text-secondary);
        }
        .nav-link:hover { background-color: var(--bg-card); color: var(--text-primary); }
        .nav-link.active { background: var(--accent-bg); color: var(--accent-light); }
        .nav-link.active .nav-icon { color: var(--accent-light); }

        .nav-icon { flex-shrink: 0; }
        .nav-label { font-weight: 550; font-size: 13px; white-space: nowrap; text-align: left; }

        .upcoming-events-sidebar { margin-top: auto; margin-bottom: var(--space-4); padding: 0 2px; }
        .section-title { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.7px; color: var(--text-muted); margin-bottom: 10px; }
        .event-list-mini { display: flex; flex-direction: column; gap: 8px; }
        .event-item-mini { display: flex; align-items: center; gap: 8px; padding: 6px 8px; background: rgba(255, 255, 255, 0.02); border-radius: var(--radius-sm); }
        .event-marker { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
        .event-details-mini { display: flex; flex-direction: column; overflow: hidden; }
        .event-title-mini { font-size: 12px; font-weight: 500; color: var(--text-primary); white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
        .event-time-mini { font-size: 10px; color: var(--text-muted); }

        .sidebar-footer { display: flex; align-items: center; justify-content: space-between; padding-top: var(--space-4); border-top: 1px solid var(--border); height: 48px; }
        .date-display { display: flex; flex-direction: column; }
        .date-label { font-size: 9px; font-weight: 700; color: var(--text-muted); letter-spacing: 0.5px; }
        .date-value { font-size: 11px; font-weight: 600; color: var(--text-secondary); white-space: nowrap; }

        .theme-toggle-btn {
          background: transparent;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 8px;
          border-radius: var(--radius-sm);
          transition: background 0.2s, color 0.2s;
        }
        .theme-toggle-btn:hover { background: var(--bg-card); color: var(--accent); }
      `}</style>
    </aside>
  );
};
