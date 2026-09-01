import { useMemo, useState } from 'react';
import { Plus, ArrowLeft, CheckSquare, FileText, CalendarDays, Target, Archive, Trash2, MoreVertical, Activity } from 'lucide-react';
import { useAppData } from '../../store/useAppData';
import { useNavigation } from '../../store/useNavigation';
import { Button } from '../ui/Button';
import { Dropdown } from '../ui/Dropdown';
import { EmptyState } from '../ui/EmptyState';
import { ProgressBar } from '../ui/Progress';
import { PriorityBadge } from '../ui/Badge';
import { TaskModal } from '../TaskModal';
import type { Task } from '../../types';

export function ProjectsView() {
  const { projects, getProjectComputed, updateProject, archiveProject, deleteProject } = useAppData();
  const { params, navigate, openQuickAdd } = useNavigation();
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [creatingTask, setCreatingTask] = useState(false);

  const activeProjects = useMemo(() => projects.filter((p) => p.status !== 'archived'), [projects]);
  const selected = params.projectId ? getProjectComputed(params.projectId) : null;

  if (selected) {
    const { project, tasks, notes, events, goals, taskCompletion, xpEarned, upcomingDeadlines } = selected;
    return (
      <div className="page project-detail">
        <button className="back-link" onClick={() => navigate('projects')}>
          <ArrowLeft size={14} /> Projeler
        </button>

        <div className="page-header">
          <div className="project-title-row">
            <span className="project-icon-badge" style={{ background: `${project.color}20`, color: project.color }}>{project.icon || '◆'}</span>
            <div>
              <h1>{project.name}</h1>
              {project.description && <p className="page-subtitle">{project.description}</p>}
            </div>
          </div>
          <div className="page-header-actions">
            <Button variant="primary" size="sm" onClick={() => setCreatingTask(true)}><Plus size={14} />Görev Ekle</Button>
            <Dropdown
              trigger={<Button variant="secondary" size="sm"><MoreVertical size={14} /></Button>}
              items={[
                project.status === 'archived'
                  ? { label: 'Arşivden Çıkar', onSelect: () => updateProject(project.id, { status: 'active' }) }
                  : { label: 'Arşivle', icon: <Archive size={14} />, onSelect: () => archiveProject(project.id) },
                { label: 'Sil', icon: <Trash2 size={14} />, danger: true, onSelect: () => { deleteProject(project.id); navigate('projects'); } },
              ]}
            />
          </div>
        </div>

        <div className="project-stats-row">
          <div className="ui-card project-stat">
            <span className="project-stat-value">%{taskCompletion}</span>
            <span className="project-stat-label">Görev Tamamlanma</span>
            <ProgressBar value={taskCompletion} tone="success" />
          </div>
          <div className="ui-card project-stat">
            <span className="project-stat-value">{tasks.filter((t) => t.status === 'done').length}/{tasks.length}</span>
            <span className="project-stat-label">Görevler</span>
          </div>
          <div className="ui-card project-stat">
            <span className="project-stat-value">{xpEarned}</span>
            <span className="project-stat-label">Kazanılan XP</span>
          </div>
          <div className="ui-card project-stat">
            <span className="project-stat-value">{upcomingDeadlines.length}</span>
            <span className="project-stat-label">Yaklaşan Teslim</span>
          </div>
        </div>

        <div className="project-detail-grid">
          <section className="ui-card">
            <div className="card-header"><h2><CheckSquare size={16} /> Görevler</h2></div>
            {tasks.length === 0 ? (
              <p className="muted-line">Bu projede henüz görev yok.</p>
            ) : (
              <ul className="project-task-list">
                {tasks.map((t) => (
                  <li key={t.id} className="project-task-row" onClick={() => setEditingTask(t)}>
                    <span className={t.status === 'done' ? 'done-text' : ''}>{t.title}</span>
                    <PriorityBadge priority={t.priority} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="ui-card">
            <div className="card-header"><h2><FileText size={16} /> Notlar</h2></div>
            {notes.length === 0 ? <p className="muted-line">Bu projede not yok.</p> : (
              <ul className="project-task-list">
                {notes.map((n) => (
                  <li key={n.id} className="project-task-row" onClick={() => navigate('notes', { noteId: n.id })}>
                    <span>{n.title || 'Başlıksız'}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="ui-card">
            <div className="card-header"><h2><CalendarDays size={16} /> Etkinlikler</h2></div>
            {events.length === 0 ? <p className="muted-line">Bu projede etkinlik yok.</p> : (
              <ul className="project-task-list">
                {events.map((e) => (
                  <li key={e.id} className="project-task-row" onClick={() => navigate('calendar')}>
                    <span>{e.title}</span>
                    <span className="muted-line">{e.date}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="ui-card">
            <div className="card-header"><h2><Target size={16} /> Hedefler</h2></div>
            {goals.length === 0 ? <p className="muted-line">Bu projede hedef yok.</p> : (
              <ul className="project-task-list">
                {goals.map((g) => (
                  <li key={g.id} className="project-task-row" onClick={() => navigate('goals')}>
                    <span>{g.title}</span>
                    <span className="muted-line">{g.currentValue}/{g.targetValue} {g.unit}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="ui-card" style={{ gridColumn: '1 / -1' }}>
            <div className="card-header"><h2><Activity size={16} /> Yaklaşan Teslim Tarihleri</h2></div>
            {upcomingDeadlines.length === 0 ? <p className="muted-line">Yaklaşan teslim tarihi yok.</p> : (
              <ul className="project-task-list">
                {upcomingDeadlines.map((t) => (
                  <li key={t.id} className="project-task-row" onClick={() => setEditingTask(t)}>
                    <span>{t.title}</span>
                    <span className="muted-line">{t.dueDate}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {(editingTask || creatingTask) && (
          <TaskModal
            task={editingTask ?? undefined}
            defaultStatus="inbox"
            onClose={() => { setEditingTask(null); setCreatingTask(false); }}
          />
        )}

        <style>{ProjectDetailStyles}</style>
      </div>
    );
  }

  return (
    <div className="page projects-view">
      <div className="page-header">
        <div>
          <h1>Projeler</h1>
          <p className="page-subtitle">Notlar, görevler, takvim ve hedefler arasındaki bağlantı katmanı.</p>
        </div>
        <div className="page-header-actions">
          <Button variant="primary" onClick={() => openQuickAdd('project')}><Plus size={15} />Yeni Proje</Button>
        </div>
      </div>

      {activeProjects.length === 0 ? (
        <EmptyState
          icon={<Target size={28} />}
          title="Henüz proje yok"
          description="Bir proje oluşturarak ilgili notları, görevleri, etkinlikleri ve hedefleri bir araya getir."
          action={<Button variant="primary" onClick={() => openQuickAdd('project')}>Proje Oluştur</Button>}
        />
      ) : (
        <div className="projects-grid">
          {activeProjects.map((project) => {
            const computed = getProjectComputed(project.id)!;
            return (
              <button key={project.id} className="ui-card interactive project-card" onClick={() => navigate('projects', { projectId: project.id })}>
                <div className="project-card-top">
                  <span className="project-icon-badge" style={{ background: `${project.color}20`, color: project.color }}>{project.icon || '◆'}</span>
                  <span className="muted-line">{computed.tasks.filter((t) => t.status === 'done').length}/{computed.tasks.length} görev</span>
                </div>
                <h3 className="project-card-title">{project.name}</h3>
                {project.description && <p className="project-card-desc">{project.description}</p>}
                <ProgressBar value={computed.taskCompletion} />
              </button>
            );
          })}
        </div>
      )}

      <style>{ProjectDetailStyles}</style>
    </div>
  );
}

const ProjectDetailStyles = `
  .back-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: none;
    border: none;
    color: var(--text-secondary);
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
    align-self: flex-start;
    padding: 4px 2px;
  }
  .back-link:hover { color: var(--accent-light); }

  .project-title-row { display: flex; align-items: center; gap: var(--space-3); }
  .project-icon-badge {
    width: 40px; height: 40px; border-radius: var(--radius-md);
    display: flex; align-items: center; justify-content: center;
    font-size: 18px; flex-shrink: 0;
  }

  .project-stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--space-4); }
  .project-stat { display: flex; flex-direction: column; gap: 6px; }
  .project-stat-value { font-size: 20px; font-weight: 800; font-family: var(--font-display); color: var(--text-primary); }
  .project-stat-label { font-size: 11px; color: var(--text-muted); }

  .project-detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-4); }
  .card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-3); }
  .card-header h2 { display: flex; align-items: center; gap: 8px; font-size: 14px; }
  .project-task-list { display: flex; flex-direction: column; gap: 4px; max-height: 220px; overflow-y: auto; }
  .project-task-row {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    padding: 7px 8px; border-radius: var(--radius-sm); cursor: pointer; font-size: 12.5px; color: var(--text-primary);
  }
  .project-task-row:hover { background: var(--bg-card-hover); }
  .muted-line { font-size: 12px; color: var(--text-muted); }
  .done-text { text-decoration: line-through; color: var(--text-muted); }

  .projects-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: var(--space-4); }
  .project-card { display: flex; flex-direction: column; gap: var(--space-2); text-align: left; align-items: stretch; }
  .project-card-top { display: flex; align-items: center; justify-content: space-between; }
  .project-card-title { font-size: 15px; }
  .project-card-desc { font-size: 12px; color: var(--text-secondary); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

  @media (max-width: 1150px) {
    .project-detail-grid { grid-template-columns: 1fr; }
    .project-stats-row { grid-template-columns: repeat(2, 1fr); }
  }
`;
