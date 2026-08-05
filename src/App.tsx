import { useState, useEffect, lazy, Suspense } from 'react';
import { Sidebar } from './components/Sidebar';
import { BottomTabBar } from './components/BottomTabBar';
import { MobileTopBar } from './components/MobileTopBar';
import { AuthScreen } from './components/AuthScreen';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useSyncedStorage } from './hooks/useSyncedStorage';
import { useEventNotifications } from './hooks/useEventNotifications';
import { useIsMobile } from './hooks/useIsMobile';
import { useAuth } from './context/useAuth';
import type {
  UserStats,
  Note,
  Task,
  CalendarEvent,
  Goal
} from './types';
import { X, Minus, Square } from 'lucide-react';

// Each view is its own chunk, loaded only when the user navigates to it.
const NotesView = lazy(() => import('./components/NotesView').then(m => ({ default: m.NotesView })));
const QuestBoardView = lazy(() => import('./components/QuestBoardView').then(m => ({ default: m.QuestBoardView })));
const AgendaView = lazy(() => import('./components/AgendaView').then(m => ({ default: m.AgendaView })));
const GoalsView = lazy(() => import('./components/GoalsView').then(m => ({ default: m.GoalsView })));

// Seed Data
const initialStats: UserStats = {
  level: 1,
  xp: 150,
  xpToNextLevel: 500,
  streak: 3,
  lastActiveDate: new Date().toISOString().split('T')[0]
};

const initialNotes: Note[] = [
  {
    id: '1',
    title: '🚀 Fra-NOT Rehberi',
    content: `# Fra-NOT'a Hoş Geldiniz!
Bu uygulama, günlük aktivitelerinizi ve kişisel gelişiminizi tek bir yerden takip etmeniz için tasarlanmış yeni nesil bir çalışma alanıdır.

## 🌟 Sunulan Ana Özellikler:
1. **Notlar (Notion-like)**: Sayfalar oluşturun, hiyerarşik alt sayfalar ekleyin ve notlarınızı Markdown formatında biçimlendirin.
2. **Quest Board**: Tamamlanan her görev size **XP (Deneyim Puanı)** kazandırır. Seviye atlayarak karakterinizi geliştirin!
3. **Ajanda & Takvim**: Etkinliklerinizi planlayın ve gününüzü saat saat organize edin.
4. **Hedefler (Günlük/Haftalık)**: Alışkanlık takibi yapın ve SVG halkalarında gelişiminizi izleyin.

> [!NOTE]
> Yazmaya başlamak için sağ üstteki **Düzenle** moduna tıklayabilir veya sol panelden yeni bir sayfa ekleyebilirsiniz.`,
    parentId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: '2',
    title: '📝 Günlük Fikirler',
    content: `## Bugün aklıma gelenler:
- Elektron ve React ile masaüstü uygulamaları geliştirme sürecini blog yazısı yap.
- Portföyümü çeşitlendirmek için emtia ve borsa fonlarını araştır.
- Günlük 20 sayfa kitap okuma serisine devam et.`,
    parentId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

const initialTasks: Task[] = [
  {
    id: 't1',
    title: 'İlk Görevini Tamamla! (Quest)',
    description: 'Quest Board özelliklerini test et ve ilk görevini tamamlayarak XP kazan.',
    status: 'todo',
    xpReward: 100,
    isQuest: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 't2',
    title: 'Fra-NOT Arayüzünü İncele',
    description: 'Grafikleri, takvim görünümünü ve sidebarı kontrol et.',
    status: 'todo',
    xpReward: 50,
    isQuest: false,
    createdAt: new Date().toISOString()
  },
  {
    id: 't3',
    title: 'İlk Etkinliğini Planla',
    description: 'Ajanda görünümüne saatli bir etkinlik ekle ve bildirimi test et.',
    status: 'complete',
    xpReward: 150,
    isQuest: false,
    createdAt: new Date().toISOString()
  }
];

const initialEvents: CalendarEvent[] = [
  {
    id: 'e1',
    title: 'Proje Değerlendirmesi',
    description: 'Fra-NOT projesinin özelliklerinin gözden geçirilmesi.',
    date: new Date().toISOString().split('T')[0],
    startTime: '10:00',
    endTime: '11:30',
    color: 'var(--accent)'
  },
  {
    id: 'e2',
    title: 'Yatırım ve Finans Toplantısı',
    description: 'Haftalık portföy dağılımı ve kar durumunun kontrol edilmesi.',
    date: new Date(Date.now() + 86400000).toISOString().split('T')[0], // Tomorrow
    startTime: '14:00',
    endTime: '15:00',
    color: 'var(--accent-green)'
  }
];

const initialGoals: Goal[] = [
  {
    id: 'g1',
    title: 'Su Tüketimi',
    targetValue: 3,
    currentValue: 1.5,
    unit: 'Litre',
    period: 'daily',
    category: 'Spor/Sağlık',
    createdAt: new Date().toISOString()
  },
  {
    id: 'g2',
    title: 'Kitap Oku',
    targetValue: 20,
    currentValue: 10,
    unit: 'Sayfa',
    period: 'daily',
    category: 'Eğitim',
    createdAt: new Date().toISOString()
  },
  {
    id: 'g3',
    title: 'Haftalık Yazılım Geliştirme',
    targetValue: 15,
    currentValue: 5,
    unit: 'Saat',
    period: 'weekly',
    category: 'İş/Kariyer',
    createdAt: new Date().toISOString()
  }
];

export default function App() {
  const isElectron = !!window.electronAPI;
  const isMobile = useIsMobile();
  const { user, loading: authLoading } = useAuth();
  const [currentView, setCurrentView] = useState('notes');
  const [theme, setTheme] = useLocalStorage<'dark' | 'light'>('fvt-theme', 'dark');
  const [usernameInput, setUsernameInput] = useState('');
  const [guestMode, setGuestMode] = useLocalStorage<boolean>('fvt-guest-mode', false);

  // Cloud sync id: when a user is logged in, these hooks mirror to
  // Supabase so the same account stays in sync across devices. Guests
  // (or while logged out) fall back to plain localStorage.
  const syncId = user?.id ?? null;

  // App States with persistent, account-synced storage hooks
  const [stats, setStats] = useSyncedStorage<UserStats>('fvt-stats', initialStats, syncId);
  const [notes, setNotes] = useSyncedStorage<Note[]>('fvt-notes', initialNotes, syncId);
  const [tasks, setTasks] = useSyncedStorage<Task[]>('fvt-tasks', initialTasks, syncId);
  const [events, setEvents] = useSyncedStorage<CalendarEvent[]>('fvt-events', initialEvents, syncId);
  const [goals, setGoals] = useSyncedStorage<Goal[]>('fvt-goals', initialGoals, syncId);

  useEventNotifications(events);

  // Set theme data-attribute on body
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Window actions utilizing native Electron Preload methods
  const handleMinimize = () => {
    if (window.electronAPI) {
      window.electronAPI.minimize();
    }
  };

  const handleMaximize = () => {
    if (window.electronAPI) {
      window.electronAPI.maximize();
    }
  };

  const handleClose = () => {
    if (window.electronAPI) {
      window.electronAPI.close();
    }
  };

  const handleStartOnboarding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameInput.trim()) return;
    setStats(prev => ({
      ...prev,
      username: usernameInput.trim()
    }));
  };

  // Render active workspace view
  const renderActiveView = () => {
    switch (currentView) {
      case 'notes':
        return <NotesView notes={notes} setNotes={setNotes} />;
      case 'quests':
        return <QuestBoardView tasks={tasks} setTasks={setTasks} setStats={setStats} />;
      case 'agenda':
        return <AgendaView events={events} setEvents={setEvents} />;
      case 'goals':
        return <GoalsView goals={goals} setGoals={setGoals} />;
      default:
        return <NotesView notes={notes} setNotes={setNotes} />;
    }
  };

  if (authLoading) {
    return <div className="auth-loading" data-theme={theme} />;
  }

  if (!user && !guestMode) {
    return (
      <div data-theme={theme}>
        <AuthScreen onContinueAsGuest={() => setGuestMode(true)} />
      </div>
    );
  }

  if (!stats.username) {
    return (
      <div className="onboarding-container" data-theme={theme}>
        <div className="onboarding-card glass-panel fade-in">
          <div className="onboarding-logo">
            <img src="./favicon.svg" alt="Fra-NOT Logo" style={{ width: '80px', height: '80px', objectFit: 'contain', marginBottom: '10px' }} />
            <h2>Fra-NOT</h2>
          </div>
          <p className="onboarding-desc">
            Çalışma alanınıza hoş geldiniz. Başlamadan önce kullanıcı adınızı girin:
          </p>
          <form onSubmit={handleStartOnboarding} className="onboarding-form">
            <input
              type="text"
              placeholder="Kullanıcı adınız..."
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              maxLength={20}
              required
              autoFocus
            />
            <button type="submit" className="btn-primary">
              Çalışma Alanını Başlat
            </button>
          </form>
        </div>
        
        <style>{`
          .onboarding-container {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 100vw;
            height: 100vh;
            background-color: var(--bg-app);
            color: var(--text-primary);
          }
          .onboarding-card {
            width: 400px;
            padding: 36px 30px;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 20px;
            text-align: center;
            border-radius: 16px;
          }
          .onboarding-logo {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 8px;
          }
          .onboarding-logo h2 {
            font-size: 24px;
            font-family: var(--font-display);
            background: linear-gradient(135deg, var(--text-primary) 30%, var(--accent-light));
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
          }
          .onboarding-desc {
            font-size: 13px;
            color: var(--text-secondary);
            line-height: 1.5;
          }
          .onboarding-form {
            display: flex;
            flex-direction: column;
            gap: 14px;
            width: 100%;
          }
          .onboarding-form input {
            width: 100%;
            padding: 10px 14px;
            text-align: center;
          }
          .onboarding-form button {
            width: 100%;
            justify-content: center;
            padding: 10px;
            font-size: 13px;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className={`app-root ${!isElectron ? 'web-mode' : ''}`}>
      {/* Titlebar for Electron Frameless Mode */}
      <header className="titlebar">
        <div className="titlebar-title">
          <img src="./favicon.svg" alt="Fra-NOT Logo" style={{ width: '16px', height: '16px', marginRight: '6px', objectFit: 'contain' }} />
          <span>Fra-NOT</span>
        </div>
        <div className="titlebar-controls">
          <button className="titlebar-ctrl-btn minimize" onClick={handleMinimize} title="Küçült">
            <Minus size={10} />
          </button>
          <button className="titlebar-ctrl-btn maximize" onClick={handleMaximize} title="Ekranı Kapla">
            <Square size={8} />
          </button>
          <button className="titlebar-ctrl-btn close" onClick={handleClose} title="Kapat">
            <X size={10} />
          </button>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <div className={`app-container ${isMobile ? 'mobile' : ''}`}>
        {isMobile ? (
          <MobileTopBar
            stats={stats}
            setStats={setStats}
            theme={theme}
            setTheme={setTheme}
            isGuest={!user && guestMode}
            onRequestLogin={() => setGuestMode(false)}
          />
        ) : (
          <Sidebar
            currentView={currentView}
            setCurrentView={setCurrentView}
            stats={stats}
            setStats={setStats}
            theme={theme}
            setTheme={setTheme}
            events={events}
            isGuest={!user && guestMode}
            onRequestLogin={() => setGuestMode(false)}
          />
        )}

        <main className={`workspace-panel ${isMobile ? 'mobile' : ''}`}>
          <Suspense fallback={null}>
            {renderActiveView()}
          </Suspense>
        </main>

        {isMobile && <BottomTabBar currentView={currentView} setCurrentView={setCurrentView} />}
      </div>

      <style>{`
        .app-root {
          display: flex;
          flex-direction: column;
          height: 100vh;
          width: 100vw;
          overflow: hidden;
        }

        .web-mode {
          --titlebar-height: 0px;
        }

        .web-mode .titlebar {
          display: none;
        }

        /* Titlebar buttons */
        .titlebar-ctrl-btn {
          background: transparent;
          border: none;
          color: var(--text-secondary);
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s;
          border-radius: 4px;
        }

        .titlebar-ctrl-btn:hover {
          background: var(--bg-card-hover);
          color: var(--text-primary);
        }

        .titlebar-ctrl-btn.close:hover {
          background: var(--accent-red);
          color: white;
        }
      `}</style>
    </div>
  );
}
