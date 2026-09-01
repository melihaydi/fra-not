import { useMemo, useState } from 'react';
import { Plus, Clock, FolderKanban, CheckSquare, MoreVertical } from 'lucide-react';
import { useAppData } from '../../store/useAppData';
import { useNavigation } from '../../store/useNavigation';
import { useIsMobile } from '../../hooks/useIsMobile';
import { TaskModal } from '../TaskModal';
import { PriorityBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Dropdown } from '../ui/Dropdown';
import { EmptyState } from '../ui/EmptyState';
import { SegmentedControl } from '../ui/SegmentedControl';
import type { Task, TaskStatus } from '../../types';

const COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: 'inbox', label: 'Gelen Kutusu' },
  { id: 'today', label: 'Bugün' },
  { id: 'in_progress', label: 'Devam Ediyor' },
  { id: 'waiting', label: 'Bekliyor' },
  { id: 'done', label: 'Tamamlandı' },
];

export function TasksView() {
  const { tasks, projects, setTaskStatus } = useAppData();
  const { params, navigate } = useNavigation();
  const isMobile = useIsMobile();
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [creatingInStatus, setCreatingInStatus] = useState<TaskStatus | null>(null);
  const [mobileColumn, setMobileColumn] = useState<TaskStatus>('today');
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  // Follow an incoming taskId route param (e.g. from the command palette)
  // by adjusting state during render rather than in an effect.
  const [lastTaskIdParam, setLastTaskIdParam] = useState(params.taskId);
  if (params.taskId && params.taskId !== lastTaskIdParam) {
    setLastTaskIdParam(params.taskId);
    const t = tasks.find((x) => x.id === params.taskId);
    if (t) setEditingTask(t);
  }

  const closeModal = () => {
    setEditingTask(null);
    setCreatingInStatus(null);
    if (params.taskId) navigate('tasks');
  };

  const projectFor = (id?: string | null) => (id ? projects.find((p) => p.id === id) : undefined);

  const grouped = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = { inbox: [], today: [], in_progress: [], waiting: [], done: [] };
    tasks.forEach((t) => map[t.status].push(t));
    (Object.keys(map) as TaskStatus[]).forEach((k) =>
      map[k].sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'))
    );
    return map;
  }, [tasks]);

  const renderCard = (task: Task, draggable: boolean) => {
    const project = projectFor(task.projectId);
    return (
      <div
        key={task.id}
        className="task-kanban-card"
        draggable={draggable}
        onDragStart={(e) => { e.dataTransfer.setData('text/task-id', task.id); }}
        onClick={() => setEditingTask(task)}
      >
        <div className="task-kanban-top">
          <PriorityBadge priority={task.priority} />
          {!isMobile ? null : (
            <Dropdown
              trigger={<Button variant="ghost" size="sm" onClick={(e) => e.stopPropagation()}><MoreVertical size={14} /></Button>}
              items={COLUMNS.filter((c) => c.id !== task.status).map((c) => ({ label: `${c.label}'a taşı`, onSelect: () => setTaskStatus(task.id, c.id) }))}
            />
          )}
        </div>
        <h4 className="task-kanban-title">{task.title}</h4>
        <div className="task-kanban-meta">
          {task.dueDate && <span className="meta-chip"><Clock size={11} />{task.dueDate}{task.time ? ` ${task.time}` : ''}</span>}
          {project && <span className="meta-chip" style={{ color: project.color }}><FolderKanban size={11} />{project.name}</span>}
        </div>
        <div className="task-kanban-footer">
          <span className="task-kanban-xp">+{task.xpReward} XP</span>
          {task.tags.length > 0 && <span className="task-kanban-tags">{task.tags.slice(0, 2).join(', ')}</span>}
        </div>
      </div>
    );
  };

  return (
    <div className="page tasks-view">
      <div className="page-header">
        <div>
          <h1>Görevler</h1>
          <p className="page-subtitle">Görevleri organize et, tamamla ve XP kazan.</p>
        </div>
        <div className="page-header-actions">
          <Button variant="primary" onClick={() => setCreatingInStatus('inbox')}><Plus size={15} />Yeni Görev</Button>
        </div>
      </div>

      {isMobile ? (
        <div className="tasks-mobile">
          <SegmentedControl
            options={COLUMNS.map((c) => ({ value: c.id, label: `${c.label} (${grouped[c.id].length})` }))}
            value={mobileColumn}
            onChange={setMobileColumn}
          />
          <div className="tasks-mobile-list">
            {grouped[mobileColumn].length === 0 ? (
              <EmptyState icon={<CheckSquare size={26} />} title="Bu kolonda görev yok" />
            ) : (
              grouped[mobileColumn].map((t) => renderCard(t, false))
            )}
          </div>
        </div>
      ) : (
        <div className="kanban-board">
          {COLUMNS.map((col) => (
            <div
              key={col.id}
              className={`kanban-column ${dragOverColumn === col.id ? 'drag-over' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragOverColumn(col.id); }}
              onDragLeave={() => setDragOverColumn((c) => (c === col.id ? null : c))}
              onDrop={(e) => {
                e.preventDefault();
                const taskId = e.dataTransfer.getData('text/task-id');
                if (taskId) setTaskStatus(taskId, col.id);
                setDragOverColumn(null);
              }}
            >
              <div className="kanban-column-header">
                <span>{col.label}</span>
                <div className="kanban-column-header-right">
                  <span className="column-count">{grouped[col.id].length}</span>
                  <button className="column-add-btn" onClick={() => setCreatingInStatus(col.id)} aria-label={`${col.label} kolonuna görev ekle`}>
                    <Plus size={14} />
                  </button>
                </div>
              </div>
              <div className="kanban-column-body">
                {grouped[col.id].length === 0 ? (
                  <div className="kanban-empty">Görev yok</div>
                ) : (
                  grouped[col.id].map((t) => renderCard(t, true))
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {(editingTask || creatingInStatus) && (
        <TaskModal task={editingTask ?? undefined} defaultStatus={creatingInStatus ?? 'inbox'} onClose={closeModal} />
      )}

      <style>{`
        .kanban-board { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: var(--space-4); flex: 1; min-height: 0; }
        .kanban-column {
          display: flex;
          flex-direction: column;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          padding: var(--space-3);
          gap: var(--space-3);
          min-height: 0;
          transition: border-color 0.15s ease, background-color 0.15s ease;
        }
        .kanban-column.drag-over { border-color: var(--accent); background: var(--accent-bg); }

        .kanban-column-header { display: flex; align-items: center; justify-content: space-between; padding: 0 4px; }
        .kanban-column-header span:first-child { font-size: 12.5px; font-weight: 700; color: var(--text-primary); }
        .kanban-column-header-right { display: flex; align-items: center; gap: 6px; }
        .column-count { font-size: 10.5px; font-weight: 700; color: var(--text-muted); background: rgba(255,255,255,0.05); padding: 1px 7px; border-radius: 10px; }
        .column-add-btn { background: transparent; border: none; color: var(--text-muted); cursor: pointer; display: flex; padding: 3px; border-radius: 4px; }
        .column-add-btn:hover { background: var(--bg-card-hover); color: var(--accent-light); }

        .kanban-column-body { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: var(--space-2); padding-right: 2px; }
        .kanban-empty { text-align: center; font-size: 11.5px; color: var(--text-muted); padding: 20px 0; border: 1px dashed var(--border); border-radius: var(--radius-md); }

        .task-kanban-card {
          background: var(--bg-app);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          padding: 10px 12px;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          gap: 6px;
          transition: border-color 0.15s ease, transform 0.1s ease;
        }
        .task-kanban-card:hover { border-color: var(--border-hover); }
        .task-kanban-card[draggable="true"] { cursor: grab; }
        .task-kanban-top { display: flex; align-items: center; justify-content: space-between; }
        .task-kanban-title { font-size: 13px; font-weight: 600; color: var(--text-primary); line-height: 1.35; }
        .task-kanban-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .meta-chip { display: inline-flex; align-items: center; gap: 3px; font-size: 10.5px; color: var(--text-muted); }
        .task-kanban-footer { display: flex; align-items: center; justify-content: space-between; padding-top: 4px; border-top: 1px solid var(--border); }
        .task-kanban-xp { font-size: 10.5px; font-weight: 700; color: var(--accent-light); }
        .task-kanban-tags { font-size: 10px; color: var(--text-muted); }

        .tasks-mobile { display: flex; flex-direction: column; gap: var(--space-4); flex: 1; min-height: 0; }
        .tasks-mobile-list { display: flex; flex-direction: column; gap: var(--space-2); overflow-y: auto; }

        @media (max-width: 1400px) and (min-width: 1151px) {
          .kanban-board { grid-template-columns: repeat(5, minmax(180px, 1fr)); overflow-x: auto; }
        }
      `}</style>
    </div>
  );
}
