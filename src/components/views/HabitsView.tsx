import { useMemo, useState } from 'react';
import { Plus, Repeat, Flame, CheckCircle2, Circle } from 'lucide-react';
import { useAppData } from '../../store/useAppData';
import { HabitModal } from '../HabitModal';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { addDays, todayISO } from '../../lib/date';
import { isScheduledDay } from '../../lib/habits';
import type { Habit } from '../../types';

const LAST_14_DAYS = Array.from({ length: 14 }, (_, i) => addDays(todayISO(), -(13 - i)));

export function HabitsView() {
  const { habits, toggleHabitToday, projects } = useAppData();
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [creating, setCreating] = useState(false);
  const today = todayISO();

  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);
  const projectFor = (id?: string | null) => (id ? projects.find((p) => p.id === id) : undefined);

  return (
    <div className="page habits-view">
      <div className="page-header">
        <div>
          <h1>Alışkanlıklar</h1>
          <p className="page-subtitle">Düzenli tekrarları takip et, serini koru.</p>
        </div>
        <div className="page-header-actions">
          <Button variant="primary" onClick={() => setCreating(true)}><Plus size={15} />Yeni Alışkanlık</Button>
        </div>
      </div>

      {activeHabits.length === 0 ? (
        <EmptyState icon={<Repeat size={28} />} title="Henüz alışkanlık yok" description="Düzenli tekrar etmek istediğin bir şeyi ekle." action={<Button variant="primary" onClick={() => setCreating(true)}>Alışkanlık Ekle</Button>} />
      ) : (
        <div className="habits-list">
          {activeHabits.map((h) => {
            const done = !!h.history[today];
            const project = projectFor(h.projectId);
            return (
              <div key={h.id} className="ui-card habit-row">
                <button className={`habit-check-btn ${done ? 'done' : ''}`} onClick={() => toggleHabitToday(h.id)} aria-label={`"${h.title}" bugün tamamlandı`}>
                  {done ? <CheckCircle2 size={26} /> : <Circle size={26} />}
                </button>

                <div className="habit-info" onClick={() => setEditingHabit(h)}>
                  <div className="habit-title-row">
                    <span className="habit-title">{h.title}</span>
                    {h.streak > 0 && <span className="streak-badge"><Flame size={11} />{h.streak}</span>}
                  </div>
                  <span className="muted-line">
                    {h.recurrence === 'daily' ? 'Her gün' : 'Belirli günler'} · En uzun seri {h.longestStreak} gün{project && <> · {project.name}</>}
                  </span>
                </div>

                <div className="habit-history">
                  {LAST_14_DAYS.map((d) => {
                    const scheduled = isScheduledDay(h, d);
                    const completed = !!h.history[d];
                    return (
                      <span
                        key={d}
                        className={`history-dot ${completed ? 'completed' : ''} ${!scheduled ? 'off' : ''}`}
                        title={d}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editingHabit && <HabitModal habit={editingHabit} onClose={() => setEditingHabit(null)} />}
      {creating && <HabitModal onClose={() => setCreating(false)} />}

      <style>{`
        .habits-list { display: flex; flex-direction: column; gap: var(--space-3); }
        .habit-row { display: flex; align-items: center; gap: var(--space-4); }
        .habit-check-btn { background: none; border: none; color: var(--text-muted); cursor: pointer; display: flex; flex-shrink: 0; }
        .habit-check-btn.done { color: var(--color-success); }
        .habit-info { flex: 1; min-width: 0; cursor: pointer; display: flex; flex-direction: column; gap: 3px; }
        .habit-title-row { display: flex; align-items: center; gap: 8px; }
        .habit-title { font-size: 14px; font-weight: 600; color: var(--text-primary); }
        .streak-badge { display: inline-flex; align-items: center; gap: 3px; font-size: 11px; font-weight: 700; color: var(--color-warning); background: var(--color-warning-bg); padding: 1px 6px; border-radius: var(--radius-pill); }
        .muted-line { font-size: 11.5px; color: var(--text-muted); }
        .habit-history { display: flex; gap: 4px; flex-shrink: 0; }
        .history-dot { width: 10px; height: 10px; border-radius: 3px; background: var(--border); }
        .history-dot.completed { background: var(--accent); }
        .history-dot.off { background: transparent; border: 1px dashed var(--border); }

        @media (max-width: 700px) {
          .habit-row { flex-wrap: wrap; }
          .habit-history { width: 100%; justify-content: flex-start; }
        }
      `}</style>
    </div>
  );
}
