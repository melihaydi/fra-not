import React from 'react';
import { Sun, Moon, LogOut } from 'lucide-react';
import type { UserStats } from '../types';
import { useAuth } from '../context/useAuth';

interface MobileTopBarProps {
  stats: UserStats;
  setStats: React.Dispatch<React.SetStateAction<UserStats>>;
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
  isGuest: boolean;
  onRequestLogin: () => void;
}

export const MobileTopBar: React.FC<MobileTopBarProps> = ({ stats, setStats, theme, setTheme, isGuest, onRequestLogin }) => {
  const { user, signOut } = useAuth();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const triggerPhotoUpload = () => {
    fileInputRef.current?.click();
  };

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

  const xpPercentage = Math.min(100, Math.floor((stats.xp / stats.xpToNextLevel) * 100));

  return (
    <header className="mobile-top-bar">
      <div className="mtb-brand">
        <img src="./favicon.svg" alt="Fra-NOT" className="mtb-logo" />
        <span className="mtb-title">Fra-NOT</span>
      </div>

      <div className="mtb-right">
        <div className="mtb-level-pill" title={`XP: ${stats.xp} / ${stats.xpToNextLevel}`}>
          <span>Lvl {stats.level}</span>
          <div className="mtb-xp-track">
            <div className="mtb-xp-fill" style={{ width: `${xpPercentage}%` }} />
          </div>
        </div>

        <button className="mtb-theme-btn" onClick={toggleTheme} title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}>
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        {user && (
          <button className="mtb-theme-btn" onClick={signOut} title={`Çıkış Yap (${user.email})`}>
            <LogOut size={17} />
          </button>
        )}
        {isGuest && (
          <button className="mtb-login-btn" onClick={onRequestLogin} title="Senkronizasyon için giriş yap">
            Giriş Yap
          </button>
        )}

        <input type="file" ref={fileInputRef} onChange={handlePhotoChange} accept="image/*" style={{ display: 'none' }} />
        <div className="mtb-avatar" onClick={triggerPhotoUpload} title="Profil Fotoğrafı Yükle">
          {stats.avatarUrl ? (
            <img src={stats.avatarUrl} alt="Avatar" className="mtb-avatar-img" />
          ) : (
            <span>{(stats.username || 'G').charAt(0).toUpperCase()}</span>
          )}
        </div>
      </div>

      <style>{`
        .mobile-top-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 10px 14px;
          padding-top: calc(10px + env(safe-area-inset-top, 0px));
          background: var(--bg-sidebar);
          border-bottom: 1px solid var(--border);
          flex-shrink: 0;
        }

        .mtb-brand {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }

        .mtb-logo {
          width: 22px;
          height: 22px;
          object-fit: contain;
        }

        .mtb-title {
          font-family: var(--font-display);
          font-weight: 800;
          font-size: 15px;
          background: linear-gradient(135deg, var(--text-primary) 30%, var(--accent-light));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .mtb-right {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }

        .mtb-level-pill {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 3px;
        }

        .mtb-level-pill span {
          font-size: 10px;
          font-weight: 700;
          color: var(--text-secondary);
        }

        .mtb-xp-track {
          width: 46px;
          height: 4px;
          border-radius: 2px;
          background: var(--border);
          overflow: hidden;
        }

        .mtb-xp-fill {
          height: 100%;
          background: linear-gradient(90deg, var(--accent) 0%, var(--accent-light) 100%);
        }

        .mtb-theme-btn {
          background: transparent;
          border: none;
          color: var(--text-secondary);
          padding: 8px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .mtb-login-btn {
          background: var(--accent-bg);
          border: 1px solid rgba(168, 85, 247, 0.2);
          color: var(--accent);
          padding: 6px 10px;
          border-radius: 8px;
          font-size: 11px;
          font-weight: 600;
          white-space: nowrap;
        }

        .mtb-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--accent) 0%, var(--accent-light) 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-display);
          font-weight: 800;
          font-size: 13px;
          color: white;
          overflow: hidden;
          flex-shrink: 0;
        }

        .mtb-avatar-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
      `}</style>
    </header>
  );
};
