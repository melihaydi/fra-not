import { useMemo, useState } from 'react';
import { CheckSquare, Circle, CheckCircle2, Clock, FolderKanban, FileText, Target, Repeat, Flame, Zap, Timer, ListChecks, Plus } from 'lucide-react';
import { useAppData } from '../../store/useAppData';
import { useNavigation } from '../../store/useNavigation';
import { todayISO, formatFriendlyDate } from '../../lib/date';
import { xpProgressPercent } from '../../lib/xp';
import { PriorityBadge } from '../ui/Badge';
import { ProgressRing } from '../ui/Progress';
import { Button, IconButton } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import type { Task } from '../../types';

const PRIORITY_ORDER: Record<Task['priority'], number> = { critical: 0, high: 1, medium: 2, low: 3 };

export function TodayView() {
  const { stats, tasks, events, goals, habits, notes, projects, xpTransactions, setTaskStatus, toggleHabitToday, adjustGoalValue, logFocusSession } = useAppData();
  const { navigate, openQuickAdd } = useNavigation();
  const today = todayISO();
  const [focusMinutes, setFocusMinutes] = useState(25);

  const todaysTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.status !== 'done' && (t.status === 'today' || t.status === 'in_progress' || t.dueDate === today))
        .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || (a.time ?? '99:99').localeCompare(b.time ?? '99:99')),
    [tasks, today]
  );

  const todaysEvents = useMemo(
    () => events.filter((e) => e.date === today).sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? '')),
    [events, today]
  );

  const dailyGoals = useMemo(() => goals.filter((g) => !g.archived && g.period === 'daily'), [goals]);
  const todaysHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);
  const recentNotes = useMemo(
    () => notes.filter((n) => !n.trashed && !n.archived).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5),
    [notes]
  );

  const tasksCompletedToday = tasks.filter((t) => t.completedAt?.startsWith(today)).length;
  const xpEarnedToday = xpTransactions.filter((t) => t.createdAt.startsWith(today)).reduce((sum, t) => sum + Math.max(0, t.amount), 0);
  const focusMinutesToday = stats.focusMinutesDate === today ? stats.focusMinutesToday ?? 0 : 0;

  const hour = new Date().getHours();
  const greeting = hour < 6 ? 'İyi geceler' : hour < 12 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar';

  const projectFor = (id?: string | null) => (id ? projects.find((p) => p.id === id) : undefined);

  return (
    <div className="page today-view">
      <div className="today-header ui-card">
        <div>
          <h1>{greeting}, {stats.username || 'Gezgin'}.</h1>
          <p className="page-subtitle">{formatFriendlyDate(today)}</p>
        </div>
        <div className="today-header-stats">
          <div className="stat-pill">
            <Zap size={15} className="text-purple" />
            <div>
              <span className="stat-pill-value">Seviye {stats.level}</span>
              <span className="stat-pill-sub">{stats.xp}/{stats.xpToNextLevel} XP</span>
            </div>
          </div>
          <div className="stat-pill">
            <Flame size={15} style={{ color: 'var(--color-warning)' }} />
            <div>
              <span className="stat-pill-value">{stats.streak} gün</span>
              <span className="stat-pill-sub">seri (en uzun {stats.longestStreak})</span>
            </div>
          </div>
        </div>
      </div>

      <div className="today-grid">
        <section className="ui-card today-tasks-card">
          <div className="card-header">
            <h2><ListChecks size={17} /> Bugünün Görevleri</h2>
            <Button size="sm" variant="ghost" onClick={() => openQuickAdd('task')}><Plus size={14} />Ekle</Button>
          </div>
          {todaysTasks.length === 0 ? (
            <EmptyState
              icon={<CheckSquare size={28} />}
              title="Bugün için görev yok"
              description="Programın temiz. Yeni bir görev oluşturarak başla."
              action={<Button size="sm" variant="primary" onClick={() => openQuickAdd('task')}>Görev Oluştur</Button>}
            />
          ) : (
            <ul className="today-task-list">
              {todaysTasks.map((task) => {
                const project = projectFor(task.projectId);
                return (
                  <li key={task.id} className="today-task-row">
                    <button
                      className="task-complete-toggle"
                      onClick={() => setTaskStatus(task.id, 'done')}
                      aria-label={`"${task.title}" tamamla`}
                      title="Tamamla"
                    >
                      <Circle size={18} />
                    </button>
                    <div className="task-row-main" onClick={() => navigate('tasks', { taskId: task.id })}>
                      <span className="task-row-title">{task.title}</span>
                      <div className="task-row-meta">
                        <PriorityBadge priority={task.priority} />
                        {task.time && <span className="meta-chip"><Clock size={11} />{task.time}</span>}
                        {project && <span className="meta-chip" style={{ color: project.color }}><FolderKanban size={11} />{project.name}</span>}
                      </div>
                    </div>
                    <span className="task-row-xp">+{task.xpReward}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="today-side-col">
          <section className="ui-card">
            <div className="card-header">
              <h2><Clock size={17} /> Ajanda</h2>
              <Button size="sm" variant="ghost" onClick={() => navigate('calendar')}>Takvim</Button>
            </div>
            {todaysEvents.length === 0 ? (
              <p className="muted-line">Bugün planlanmış etkinlik yok.</p>
            ) : (
              <ul className="mini-timeline">
                {todaysEvents.map((e) => (
                  <li key={e.id} className="mini-timeline-row">
                    <span className="mini-timeline-time">{e.startTime ?? '—'}</span>
                    <span className="mini-timeline-dot" style={{ background: e.color || 'var(--accent)' }} />
                    <span className="mini-timeline-title">{e.title}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="ui-card">
            <div className="card-header">
              <h2><Target size={17} /> Günlük Hedefler</h2>
              <Button size="sm" variant="ghost" onClick={() => navigate('goals')}>Tümü</Button>
            </div>
            {dailyGoals.length === 0 ? (
              <p className="muted-line">Henüz günlük hedef yok.</p>
            ) : (
              <ul className="mini-goal-list">
                {dailyGoals.slice(0, 4).map((g) => (
                  <li key={g.id} className="mini-goal-row">
                    <div className="mini-goal-info">
                      <span>{g.title}</span>
                      <span className="muted-line">{g.currentValue}/{g.targetValue} {g.unit}</span>
                    </div>
                    <div className="mini-goal-actions">
                      <IconButton aria-label="Azalt" size="sm" onClick={() => adjustGoalValue(g.id, -1)}>−</IconButton>
                      <IconButton aria-label="Artır" size="sm" onClick={() => adjustGoalValue(g.id, 1)}>+</IconButton>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="ui-card">
            <div className="card-header">
              <h2><Repeat size={17} /> Alışkanlıklar</h2>
              <Button size="sm" variant="ghost" onClick={() => navigate('habits')}>Tümü</Button>
            </div>
            {todaysHabits.length === 0 ? (
              <p className="muted-line">Henüz alışkanlık eklenmedi.</p>
            ) : (
              <ul className="mini-habit-list">
                {todaysHabits.slice(0, 5).map((h) => {
                  const done = !!h.history[today];
                  return (
                    <li key={h.id} className="mini-habit-row">
                      <button className={`habit-check ${done ? 'done' : ''}`} onClick={() => toggleHabitToday(h.id)} aria-label={`"${h.title}" işaretle`}>
                        {done ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                      </button>
                      <span className={done ? 'done-text' : ''}>{h.title}</span>
                      {h.streak > 0 && <span className="habit-streak"><Flame size={11} />{h.streak}</span>}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      <div className="today-bottom-grid">
        <section className="ui-card">
          <div className="card-header">
            <h2><FileText size={17} /> Son Notlar</h2>
            <Button size="sm" variant="ghost" onClick={() => navigate('notes')}>Tümü</Button>
          </div>
          {recentNotes.length === 0 ? (
            <p className="muted-line">Henüz not yok.</p>
          ) : (
            <ul className="recent-notes-list">
              {recentNotes.map((n) => (
                <li key={n.id} className="recent-note-row" onClick={() => navigate('notes', { noteId: n.id })}>
                  <span className="recent-note-title">{n.icon ? `${n.icon} ` : ''}{n.title || 'Başlıksız'}</span>
                  <span className="muted-line">{new Date(n.updatedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="ui-card">
          <div className="card-header">
            <h2><Zap size={17} /> Verimlilik</h2>
          </div>
          <div className="productivity-stats">
            <div className="prod-stat">
              <span className="prod-value">{xpEarnedToday}</span>
              <span className="prod-label">XP bugün</span>
            </div>
            <div className="prod-stat">
              <span className="prod-value">{tasksCompletedToday}</span>
              <span className="prod-label">görev tamamlandı</span>
            </div>
            <div className="prod-stat">
              <span className="prod-value">{focusMinutesToday}dk</span>
              <span className="prod-label">odak süresi</span>
            </div>
            <div className="prod-stat">
              <ProgressRing percentage={xpProgressPercent(stats)} size={44} strokeWidth={4} />
              <span className="prod-label">seviyeye ilerleme</span>
            </div>
          </div>
          <div className="focus-session-row">
            <input type="number" min={5} max={180} value={focusMinutes} onChange={(e) => setFocusMinutes(Number(e.target.value))} />
            <span className="muted-line">dakikalık odak seansı</span>
            <Button size="sm" variant="secondary" onClick={() => logFocusSession(focusMinutes)}><Timer size={13} />Kaydet</Button>
          </div>
        </section>
      </div>

      <style>{`
        .today-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--space-4);
          flex-wrap: wrap;
        }
        .today-header h1 { font-size: 22px; margin-bottom: 2px; }

        .today-header-stats { display: flex; gap: var(--space-3); }
        .stat-pill {
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--bg-app);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          padding: 8px 12px;
        }
        .stat-pill-value { display: block; font-size: 13px; font-weight: 700; color: var(--text-primary); }
        .stat-pill-sub { display: block; font-size: 10.5px; color: var(--text-muted); }

        .today-grid { display: grid; grid-template-columns: 1.6fr 1fr; gap: var(--space-5); align-items: start; }
        .today-side-col { display: flex; flex-direction: column; gap: var(--space-5); }

        .card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-4); }
        .card-header h2 { display: flex; align-items: center; gap: 8px; font-size: 14.5px; }

        .today-task-list { display: flex; flex-direction: column; gap: 2px; max-height: 520px; overflow-y: auto; }
        .today-task-row {
          display: flex;
          align-items: center;
          gap: var(--space-3);
          padding: 10px 6px;
          border-radius: var(--radius-sm);
          transition: background 0.15s ease;
        }
        .today-task-row:hover { background: var(--bg-card-hover); }

        .task-complete-toggle { background: none; border: none; color: var(--text-muted); cursor: pointer; display: flex; padding: 2px; flex-shrink: 0; }
        .task-complete-toggle:hover { color: var(--color-success); }

        .task-row-main { flex: 1; min-width: 0; cursor: pointer; display: flex; flex-direction: column; gap: 5px; }
        .task-row-title { font-size: 13.5px; font-weight: 600; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .task-row-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .meta-chip { display: inline-flex; align-items: center; gap: 3px; font-size: 11px; color: var(--text-muted); }
        .task-row-xp { font-size: 11px; font-weight: 700; color: var(--accent-light); flex-shrink: 0; }

        .muted-line { font-size: 12.5px; color: var(--text-muted); }

        .mini-timeline { display: flex; flex-direction: column; gap: 10px; }
        .mini-timeline-row { display: flex; align-items: center; gap: 10px; font-size: 12.5px; }
        .mini-timeline-time { width: 44px; flex-shrink: 0; color: var(--text-muted); font-weight: 600; font-size: 11.5px; }
        .mini-timeline-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
        .mini-timeline-title { color: var(--text-primary); font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

        .mini-goal-list, .mini-habit-list { display: flex; flex-direction: column; gap: 10px; }
        .mini-goal-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .mini-goal-info { display: flex; flex-direction: column; gap: 2px; font-size: 12.5px; color: var(--text-primary); font-weight: 500; }
        .mini-goal-actions { display: flex; gap: 4px; }

        .mini-habit-row { display: flex; align-items: center; gap: 10px; font-size: 12.5px; color: var(--text-primary); font-weight: 500; }
        .habit-check { background: none; border: none; color: var(--text-muted); cursor: pointer; display: flex; padding: 0; }
        .habit-check.done { color: var(--color-success); }
        .done-text { text-decoration: line-through; color: var(--text-muted); }
        .habit-streak { margin-left: auto; display: inline-flex; align-items: center; gap: 3px; font-size: 11px; color: var(--color-warning); font-weight: 700; }

        .today-bottom-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-5); }

        .recent-notes-list { display: flex; flex-direction: column; gap: 4px; }
        .recent-note-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 6px; border-radius: var(--radius-sm); cursor: pointer; }
        .recent-note-row:hover { background: var(--bg-card-hover); }
        .recent-note-title { font-size: 13px; font-weight: 500; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

        .productivity-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--space-3); margin-bottom: var(--space-4); }
        .prod-stat { display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; }
        .prod-value { font-size: 18px; font-weight: 800; font-family: var(--font-display); color: var(--text-primary); }
        .prod-label { font-size: 10.5px; color: var(--text-muted); }

        .focus-session-row { display: flex; align-items: center; gap: var(--space-2); padding-top: var(--space-3); border-top: 1px solid var(--border); }
        .focus-session-row input { width: 64px; }

        @media (max-width: 1150px) {
          .today-grid { grid-template-columns: 1fr; }
          .today-bottom-grid { grid-template-columns: 1fr; }
          .today-header { flex-direction: column; align-items: flex-start; }
        }
      `}</style>
    </div>
  );
}
