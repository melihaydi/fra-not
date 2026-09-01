import { useMemo, useState } from 'react';
import { Plus, Target, CheckCircle2, Circle } from 'lucide-react';
import { useAppData } from '../../store/useAppData';
import { GoalModal } from '../GoalModal';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { ProgressRing } from '../ui/Progress';
import type { Goal, GoalPeriod } from '../../types';

const PERIOD_LABEL: Record<GoalPeriod, string> = {
  daily: 'Günlük Hedefler',
  weekly: 'Haftalık Hedefler',
  monthly: 'Aylık Hedefler',
  longterm: 'Uzun Vadeli Hedefler',
};

export function GoalsView() {
  const { goals, adjustGoalValue, projects } = useAppData();
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [creating, setCreating] = useState(false);

  const activeGoals = useMemo(() => goals.filter((g) => !g.archived), [goals]);
  const sections: GoalPeriod[] = ['daily', 'weekly', 'monthly', 'longterm'];

  const projectFor = (id?: string | null) => (id ? projects.find((p) => p.id === id) : undefined);

  return (
    <div className="page goals-view">
      <div className="page-header">
        <div>
          <h1>Hedefler</h1>
          <p className="page-subtitle">Günlük, haftalık, aylık ve uzun vadeli hedeflerini takip et.</p>
        </div>
        <div className="page-header-actions">
          <Button variant="primary" onClick={() => setCreating(true)}><Plus size={15} />Yeni Hedef</Button>
        </div>
      </div>

      {activeGoals.length === 0 ? (
        <EmptyState icon={<Target size={28} />} title="Henüz hedef yok" description="İlk hedefini oluşturarak ilerlemeni izlemeye başla." action={<Button variant="primary" onClick={() => setCreating(true)}>Hedef Oluştur</Button>} />
      ) : (
        <div className="goals-sections">
          {sections.map((period) => {
            const periodGoals = activeGoals.filter((g) => g.period === period);
            if (periodGoals.length === 0) return null;
            return (
              <section key={period} className="ui-card goals-section">
                <div className="card-header">
                  <h2>{PERIOD_LABEL[period]}</h2>
                  <span className="ui-badge ui-badge-default">{periodGoals.length}</span>
                </div>
                <div className="goals-list">
                  {periodGoals.map((g) => {
                    const pct = g.targetValue > 0 ? Math.round((g.currentValue / g.targetValue) * 100) : 0;
                    const project = projectFor(g.projectId);
                    const isCheckbox = g.measurement === 'checkbox';
                    const complete = g.currentValue >= g.targetValue;
                    return (
                      <div key={g.id} className={`goal-row ${complete ? 'complete' : ''}`}>
                        <button className="goal-row-main" onClick={() => setEditingGoal(g)}>
                          <div className="goal-row-info">
                            <span className="goal-row-title">{g.title}</span>
                            <span className="muted-line">
                              {isCheckbox ? (complete ? 'Tamamlandı' : 'Bekliyor') : `${g.currentValue} / ${g.targetValue} ${g.unit}`}
                              {project && <> · {project.name}</>}
                            </span>
                          </div>
                        </button>
                        <div className="goal-row-actions">
                          {isCheckbox ? (
                            <button className="habit-check-btn" onClick={() => adjustGoalValue(g.id, complete ? -g.targetValue : g.targetValue)} aria-label="Tamamla">
                              {complete ? <CheckCircle2 size={22} className="text-success" /> : <Circle size={22} className="text-muted" />}
                            </button>
                          ) : (
                            <>
                              <button className="adjust-btn" onClick={() => adjustGoalValue(g.id, -1)}>−</button>
                              <button className="adjust-btn" onClick={() => adjustGoalValue(g.id, 1)}>+</button>
                              <ProgressRing percentage={pct} size={48} strokeWidth={4} color={complete ? 'var(--color-success)' : 'var(--accent)'} />
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {editingGoal && <GoalModal goal={editingGoal} onClose={() => setEditingGoal(null)} />}
      {creating && <GoalModal onClose={() => setCreating(false)} />}

      <style>{`
        .goals-sections { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-4); }
        .goals-section { display: flex; flex-direction: column; }
        .card-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: var(--space-3); }
        .card-header h2 { font-size: 14px; }
        .goals-list { display: flex; flex-direction: column; gap: 4px; }
        .goal-row { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); padding: 8px 4px; border-radius: var(--radius-sm); }
        .goal-row:hover { background: var(--bg-card-hover); }
        .goal-row.complete { opacity: 0.75; }
        .goal-row-main { flex: 1; min-width: 0; background: none; border: none; text-align: left; cursor: pointer; padding: 0; }
        .goal-row-info { display: flex; flex-direction: column; gap: 3px; }
        .goal-row-title { font-size: 13px; font-weight: 600; color: var(--text-primary); }
        .muted-line { font-size: 11.5px; color: var(--text-muted); }
        .goal-row-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
        .adjust-btn { width: 26px; height: 26px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-card); color: var(--text-primary); font-weight: 700; cursor: pointer; }
        .adjust-btn:hover { border-color: var(--accent); }
        .habit-check-btn { background: none; border: none; cursor: pointer; display: flex; }

        @media (max-width: 1150px) {
          .goals-sections { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}
