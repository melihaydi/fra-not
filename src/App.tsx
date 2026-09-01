import { useState, lazy, Suspense } from 'react';
import { Sidebar } from './components/Sidebar';
import { BottomTabBar } from './components/BottomTabBar';
import { MobileTopBar } from './components/MobileTopBar';
import { AuthScreen } from './components/AuthScreen';
import { CommandPalette } from './components/CommandPalette';
import { QuickAddModal } from './components/QuickAddModal';
import { useGlobalKeyboardShortcuts } from './components/KeyboardShortcuts';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useEventNotifications } from './hooks/useEventNotifications';
import { useIsMobile } from './hooks/useIsMobile';
import { useAuth } from './context/useAuth';
import { useAppData } from './store/useAppData';
import { useNavigation } from './store/useNavigation';
import { X, Minus, Square } from 'lucide-react';

// Each view is its own chunk, loaded only when the user navigates to it.
const TodayView = lazy(() => import('./components/views/TodayView').then(m => ({ default: m.TodayView })));
const NotesView = lazy(() => import('./components/NotesView').then(m => ({ default: m.NotesView })));
const TasksView = lazy(() => import('./components/views/TasksView').then(m => ({ default: m.TasksView })));
const CalendarView = lazy(() => import('./components/views/CalendarView').then(m => ({ default: m.CalendarView })));
const ProjectsView = lazy(() => import('./components/views/ProjectsView').then(m => ({ default: m.ProjectsView })));
const GoalsView = lazy(() => import('./components/views/GoalsView').then(m => ({ default: m.GoalsView })));
const HabitsView = lazy(() => import('./components/views/HabitsView').then(m => ({ default: m.HabitsView })));
const StatisticsView = lazy(() => import('./components/views/StatisticsView').then(m => ({ default: m.StatisticsView })));
const ArchiveView = lazy(() => import('./components/views/ArchiveView').then(m => ({ default: m.ArchiveView })));
const TrashView = lazy(() => import('./components/views/TrashView').then(m => ({ default: m.TrashView })));
const SettingsView = lazy(() => import('./components/views/SettingsView').then(m => ({ default: m.SettingsView })));

export default function App() {
  const isElectron = !!window.electronAPI;
  const isMobile = useIsMobile();
  const { user, loading: authLoading } = useAuth();
  const { stats, setStats, events } = useAppData();
  const { view, notificationsEnabled, commandPaletteOpen } = useNavigation();
  const [usernameInput, setUsernameInput] = useState('');
  const [guestMode, setGuestMode] = useLocalStorage<boolean>('fvt-guest-mode', false);

  useGlobalKeyboardShortcuts();
  useEventNotifications(notificationsEnabled ? events : []);

  const handleMinimize = () => window.electronAPI?.minimize();
  const handleMaximize = () => window.electronAPI?.maximize();
  const handleClose = () => window.electronAPI?.close();

  const handleStartOnboarding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameInput.trim()) return;
    setStats(prev => ({ ...prev, username: usernameInput.trim() }));
  };

  const renderActiveView = () => {
    switch (view) {
      case 'today': return <TodayView />;
      case 'notes': return <NotesView />;
      case 'tasks': return <TasksView />;
      case 'calendar': return <CalendarView />;
      case 'projects': return <ProjectsView />;
      case 'goals': return <GoalsView />;
      case 'habits': return <HabitsView />;
      case 'statistics': return <StatisticsView />;
      case 'archive': return <ArchiveView />;
      case 'trash': return <TrashView />;
      case 'settings': return <SettingsView />;
      default: return <TodayView />;
    }
  };

  if (authLoading) {
    return <div className="auth-loading" />;
  }

  if (!user && !guestMode) {
    return <AuthScreen onContinueAsGuest={() => setGuestMode(true)} />;
  }

  if (!stats.username) {
    return (
      <div className="onboarding-container">
        <div className="onboarding-card glass-panel fade-in">
          <div className="onboarding-logo">
            <img src="./favicon.svg" alt="Fra-NOT Logo" style={{ width: '80px', height: '80px', objectFit: 'contain', marginBottom: '10px' }} />
            <h2>Fra-NOT</h2>
          </div>
          <p className="onboarding-desc">
            Kişisel üretkenlik işletim sisteminize hoş geldiniz. Başlamadan önce kullanıcı adınızı girin:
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
            border-radius: var(--radius-xl);
          }
          .onboarding-logo { display: flex; flex-direction: column; align-items: center; gap: 8px; }
          .onboarding-logo h2 {
            font-size: 24px;
            font-family: var(--font-display);
            background: linear-gradient(135deg, var(--text-primary) 30%, var(--accent-light));
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
          }
          .onboarding-desc { font-size: 13px; color: var(--text-secondary); line-height: 1.5; }
          .onboarding-form { display: flex; flex-direction: column; gap: 14px; width: 100%; }
          .onboarding-form input { width: 100%; padding: 10px 14px; text-align: center; }
          .onboarding-form button { width: 100%; justify-content: center; padding: 10px; font-size: 13px; }
        `}</style>
      </div>
    );
  }

  return (
    <div className={`app-root ${!isElectron ? 'web-mode' : ''}`}>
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

      <div className={`app-container ${isMobile ? 'mobile' : ''}`}>
        {isMobile ? (
          <MobileTopBar isGuest={!user && guestMode} onRequestLogin={() => setGuestMode(false)} />
        ) : (
          <Sidebar isGuest={!user && guestMode} onRequestLogin={() => setGuestMode(false)} />
        )}

        <main className={`workspace-panel ${isMobile ? 'mobile' : ''}`}>
          <Suspense fallback={<div className="view-loading" />}>
            {renderActiveView()}
          </Suspense>
        </main>

        {isMobile && <BottomTabBar />}
      </div>

      {commandPaletteOpen && <CommandPalette />}
      <QuickAddModal />

      <style>{`
        .app-root {
          display: flex;
          flex-direction: column;
          height: 100vh;
          width: 100vw;
          overflow: hidden;
        }

        .web-mode { --titlebar-height: 0px; }
        .web-mode .titlebar { display: none; }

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
        .titlebar-ctrl-btn:hover { background: var(--bg-card-hover); color: var(--text-primary); }
        .titlebar-ctrl-btn.close:hover { background: var(--accent-red); color: white; }

        .view-loading { width: 100%; height: 100%; }
      `}</style>
    </div>
  );
}
