import { useMemo } from 'react';
import { Archive, RotateCcw, FileText, FolderKanban, Target, Repeat } from 'lucide-react';
import { useAppData } from '../../store/useAppData';
import { useNavigation } from '../../store/useNavigation';
import { EmptyState } from '../ui/EmptyState';
import { Button } from '../ui/Button';

export function ArchiveView() {
  const { notes, projects, goals, habits, restoreNote, restoreProject, updateGoal, updateHabit } = useAppData();
  const { navigate } = useNavigation();

  const archivedNotes = useMemo(() => notes.filter((n) => n.archived && !n.trashed), [notes]);
  const archivedProjects = useMemo(() => projects.filter((p) => p.status === 'archived'), [projects]);
  const archivedGoals = useMemo(() => goals.filter((g) => g.archived), [goals]);
  const archivedHabits = useMemo(() => habits.filter((h) => h.archived), [habits]);

  const isEmpty = archivedNotes.length === 0 && archivedProjects.length === 0 && archivedGoals.length === 0 && archivedHabits.length === 0;

  return (
    <div className="page archive-view">
      <div className="page-header">
        <div>
          <h1>Arşiv</h1>
          <p className="page-subtitle">Arşivlediğin içerikler burada saklanır, istediğinde geri getirebilirsin.</p>
        </div>
      </div>

      {isEmpty ? (
        <EmptyState icon={<Archive size={28} />} title="Arşiv boş" description="Notları, projeleri, hedefleri ve alışkanlıkları arşivleyebilirsin." />
      ) : (
        <div className="archive-sections">
          {archivedNotes.length > 0 && (
            <section className="ui-card">
              <h2 className="section-heading"><FileText size={16} /> Notlar</h2>
              <ul className="archive-list">
                {archivedNotes.map((n) => (
                  <li key={n.id} className="archive-row">
                    <button className="archive-row-title" onClick={() => navigate('notes', { noteId: n.id })}>{n.title || 'Başlıksız'}</button>
                    <Button size="sm" variant="ghost" onClick={() => restoreNote(n.id)}><RotateCcw size={13} />Geri Getir</Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {archivedProjects.length > 0 && (
            <section className="ui-card">
              <h2 className="section-heading"><FolderKanban size={16} /> Projeler</h2>
              <ul className="archive-list">
                {archivedProjects.map((p) => (
                  <li key={p.id} className="archive-row">
                    <button className="archive-row-title" onClick={() => navigate('projects', { projectId: p.id })}>{p.name}</button>
                    <Button size="sm" variant="ghost" onClick={() => restoreProject(p.id)}><RotateCcw size={13} />Geri Getir</Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {archivedGoals.length > 0 && (
            <section className="ui-card">
              <h2 className="section-heading"><Target size={16} /> Hedefler</h2>
              <ul className="archive-list">
                {archivedGoals.map((g) => (
                  <li key={g.id} className="archive-row">
                    <span className="archive-row-title">{g.title}</span>
                    <Button size="sm" variant="ghost" onClick={() => updateGoal(g.id, { archived: false })}><RotateCcw size={13} />Geri Getir</Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {archivedHabits.length > 0 && (
            <section className="ui-card">
              <h2 className="section-heading"><Repeat size={16} /> Alışkanlıklar</h2>
              <ul className="archive-list">
                {archivedHabits.map((h) => (
                  <li key={h.id} className="archive-row">
                    <span className="archive-row-title">{h.title}</span>
                    <Button size="sm" variant="ghost" onClick={() => updateHabit(h.id, { archived: false })}><RotateCcw size={13} />Geri Getir</Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <style>{`
        .archive-sections { display: flex; flex-direction: column; gap: var(--space-4); }
        .section-heading { display: flex; align-items: center; gap: 8px; font-size: 14px; margin-bottom: var(--space-3); }
        .archive-list { display: flex; flex-direction: column; gap: 2px; }
        .archive-row { display: flex; align-items: center; justify-content: space-between; padding: 8px 4px; border-radius: var(--radius-sm); }
        .archive-row:hover { background: var(--bg-card-hover); }
        .archive-row-title { background: none; border: none; color: var(--text-primary); font-size: 13px; cursor: pointer; text-align: left; padding: 0; }
      `}</style>
    </div>
  );
}
