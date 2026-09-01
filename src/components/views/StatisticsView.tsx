import { useMemo, useState, type ReactNode } from 'react';
import { CheckSquare, Target, Repeat, Zap, Flame, Timer, Trophy } from 'lucide-react';
import { useAppData } from '../../store/useAppData';
import { SegmentedControl } from '../ui/SegmentedControl';
import { BarChart } from '../ui/BarChart';
import { ACHIEVEMENTS, type AchievementSnapshot } from '../../lib/achievements';
import { addDays, formatShortDate, todayISO } from '../../lib/date';

type RangeKey = 'weekly' | 'monthly' | 'yearly';

export function StatisticsView() {
  const { stats, tasks, goals, habits, xpTransactions, achievements, notes, projects } = useAppData();
  const [range, setRange] = useState<RangeKey>('weekly');

  const buckets = useMemo(() => {
    const today = todayISO();
    if (range === 'weekly') return Array.from({ length: 7 }, (_, i) => addDays(today, -(6 - i)));
    if (range === 'monthly') return Array.from({ length: 30 }, (_, i) => addDays(today, -(29 - i)));
    // yearly: 12 month buckets, represented by their first day
    return Array.from({ length: 12 }, (_, i) => {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - (11 - i));
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    });
  }, [range]);

  const isYearly = range === 'yearly';
  const bucketKey = (dateStr: string) => (isYearly ? dateStr.slice(0, 7) : dateStr);
  const bucketLabel = (dateStr: string) => (isYearly ? new Date(dateStr).toLocaleDateString('tr-TR', { month: 'short' }) : formatShortDate(dateStr).split(' ')[0]);

  const xpByBucket = useMemo(() => {
    const map = new Map(buckets.map((b) => [bucketKey(b), 0]));
    xpTransactions.forEach((t) => {
      if (t.amount <= 0) return;
      const k = bucketKey(t.createdAt.slice(0, 10));
      if (map.has(k)) map.set(k, (map.get(k) ?? 0) + t.amount);
    });
    return buckets.map((b) => ({ label: bucketLabel(b), value: map.get(bucketKey(b)) ?? 0 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buckets, xpTransactions]);

  const tasksByBucket = useMemo(() => {
    const map = new Map(buckets.map((b) => [bucketKey(b), 0]));
    tasks.forEach((t) => {
      if (!t.completedAt) return;
      const k = bucketKey(t.completedAt.slice(0, 10));
      if (map.has(k)) map.set(k, (map.get(k) ?? 0) + 1);
    });
    return buckets.map((b) => ({ label: bucketLabel(b), value: map.get(bucketKey(b)) ?? 0 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buckets, tasks]);

  const focusByBucket = useMemo(() => {
    const map = new Map(buckets.map((b) => [bucketKey(b), 0]));
    xpTransactions.filter((t) => t.source === 'focus').forEach((t) => {
      const minutesMatch = t.reason.match(/(\d+)/);
      const minutes = minutesMatch ? Number(minutesMatch[1]) : 0;
      const k = bucketKey(t.createdAt.slice(0, 10));
      if (map.has(k)) map.set(k, (map.get(k) ?? 0) + minutes);
    });
    return buckets.map((b) => ({ label: bucketLabel(b), value: map.get(bucketKey(b)) ?? 0 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buckets, xpTransactions]);

  const habitConsistency = useMemo(() => {
    if (habits.length === 0) return buckets.map((b) => ({ label: bucketLabel(b), value: 0 }));
    return buckets.map((b) => {
      let scheduled = 0;
      let completed = 0;
      habits.forEach((h) => {
        const scheduledToday = h.recurrence === 'daily' || (h.daysOfWeek ?? []).includes(new Date(`${b}T00:00:00`).getDay());
        if (scheduledToday) {
          scheduled += 1;
          if (h.history[b]) completed += 1;
        }
      });
      return { label: bucketLabel(b), value: scheduled ? Math.round((completed / scheduled) * 100) : 0 };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buckets, habits]);

  const totals = useMemo(() => {
    const rangeStart = buckets[0];
    const inRange = (dateStr?: string) => !!dateStr && dateStr >= rangeStart;
    return {
      tasksCompleted: tasks.filter((t) => inRange(t.completedAt?.slice(0, 10))).length,
      goalsCompleted: goals.filter((g) => g.currentValue >= g.targetValue && g.targetValue > 0).length,
      habitCompletions: habits.reduce((sum, h) => sum + Object.entries(h.history).filter(([d, v]) => v && inRange(d)).length, 0),
      xpEarned: xpTransactions.filter((t) => t.amount > 0 && inRange(t.createdAt.slice(0, 10))).reduce((s, t) => s + t.amount, 0),
      focusMinutes: focusByBucket.reduce((s, b) => s + b.value, 0),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buckets, tasks, goals, habits, xpTransactions]);

  const snapshot: AchievementSnapshot = {
    tasksCompleted: tasks.filter((t) => t.status === 'done').length,
    notesCreated: notes.filter((n) => !n.trashed).length,
    projectsCreated: projects.length,
    habitCompletions: habits.reduce((sum, h) => sum + Object.values(h.history).filter(Boolean).length, 0),
    goalsCompleted: goals.filter((g) => g.currentValue >= g.targetValue && g.targetValue > 0).length,
    streak: stats.streak,
    longestStreak: stats.longestStreak,
    totalXp: stats.totalXp,
    focusSessions: xpTransactions.filter((t) => t.source === 'focus').length,
  };
  const unlockedIds = new Set(achievements.map((a) => a.id));

  return (
    <div className="page statistics-view">
      <div className="page-header">
        <div>
          <h1>İstatistikler</h1>
          <p className="page-subtitle">Üretkenlik trendlerini incele.</p>
        </div>
        <div className="page-header-actions">
          <SegmentedControl options={[{ value: 'weekly', label: 'Haftalık' }, { value: 'monthly', label: 'Aylık' }, { value: 'yearly', label: 'Yıllık' }]} value={range} onChange={setRange} />
        </div>
      </div>

      <div className="stat-tiles">
        <StatTile icon={<CheckSquare size={16} />} value={totals.tasksCompleted} label="Tamamlanan Görev" />
        <StatTile icon={<Target size={16} />} value={totals.goalsCompleted} label="Tamamlanan Hedef" />
        <StatTile icon={<Repeat size={16} />} value={totals.habitCompletions} label="Alışkanlık Tekrarı" />
        <StatTile icon={<Zap size={16} />} value={totals.xpEarned} label="Kazanılan XP" />
        <StatTile icon={<Flame size={16} />} value={stats.streak} label="Güncel Seri" sub={`en uzun ${stats.longestStreak}`} />
        <StatTile icon={<Timer size={16} />} value={`${totals.focusMinutes}dk`} label="Odak Süresi" />
      </div>

      <div className="charts-grid">
        <section className="ui-card">
          <h3 className="chart-title">XP Zaman Çizelgesi</h3>
          <BarChart data={xpByBucket} color="var(--accent)" />
        </section>
        <section className="ui-card">
          <h3 className="chart-title">Tamamlanan Görevler</h3>
          <BarChart data={tasksByBucket} color="var(--color-success)" />
        </section>
        <section className="ui-card">
          <h3 className="chart-title">Alışkanlık Tutarlılığı (%)</h3>
          <BarChart data={habitConsistency} color="var(--color-info)" formatValue={(v) => `%${v}`} />
        </section>
        <section className="ui-card">
          <h3 className="chart-title">Odak Süresi (dk)</h3>
          <BarChart data={focusByBucket} color="var(--color-warning)" />
        </section>
      </div>

      <section className="ui-card">
        <div className="card-header"><h2><Trophy size={16} /> Başarımlar ({achievements.length}/{ACHIEVEMENTS.length})</h2></div>
        <div className="achievements-grid">
          {ACHIEVEMENTS.map((def) => {
            const unlocked = unlockedIds.has(def.id) || def.check(snapshot);
            return (
              <div key={def.id} className={`achievement-tile ${unlocked ? 'unlocked' : ''}`}>
                <span className="achievement-icon">{def.icon}</span>
                <div>
                  <span className="achievement-title">{def.title}</span>
                  <span className="achievement-desc">{def.description}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <style>{`
        .stat-tiles { display: grid; grid-template-columns: repeat(6, 1fr); gap: var(--space-3); }
        .charts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-4); }
        .chart-title { font-size: 13px; margin-bottom: var(--space-3); color: var(--text-secondary); }
        .card-header { display: flex; align-items: center; gap: 8px; margin-bottom: var(--space-3); }
        .card-header h2 { display: flex; align-items: center; gap: 8px; font-size: 14px; }

        .achievements-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: var(--space-2); }
        .achievement-tile {
          display: flex; align-items: center; gap: 10px;
          padding: 10px; border-radius: var(--radius-md); border: 1px solid var(--border);
          background: var(--bg-app); opacity: 0.45;
        }
        .achievement-tile.unlocked { opacity: 1; border-color: var(--border-hover); background: var(--accent-bg); }
        .achievement-icon { font-size: 18px; width: 30px; text-align: center; flex-shrink: 0; }
        .achievement-title { display: block; font-size: 12.5px; font-weight: 700; color: var(--text-primary); }
        .achievement-desc { display: block; font-size: 10.5px; color: var(--text-muted); }

        @media (max-width: 1150px) {
          .stat-tiles { grid-template-columns: repeat(3, 1fr); }
          .charts-grid { grid-template-columns: 1fr; }
        }
        @media (max-width: 560px) {
          .stat-tiles { grid-template-columns: repeat(2, 1fr); }
        }
      `}</style>
    </div>
  );
}

function StatTile({ icon, value, label, sub }: { icon: ReactNode; value: ReactNode; label: string; sub?: string }) {
  return (
    <div className="ui-card stat-tile">
      <span className="stat-tile-icon">{icon}</span>
      <span className="stat-tile-value">{value}</span>
      <span className="stat-tile-label">{label}{sub ? ` · ${sub}` : ''}</span>
      <style>{`
        .stat-tile { display: flex; flex-direction: column; gap: 4px; padding: var(--space-3); }
        .stat-tile-icon { color: var(--accent-light); }
        .stat-tile-value { font-size: 20px; font-weight: 800; font-family: var(--font-display); color: var(--text-primary); }
        .stat-tile-label { font-size: 10.5px; color: var(--text-muted); }
      `}</style>
    </div>
  );
}
