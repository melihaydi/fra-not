import { useMemo } from 'react';
import { Trash2, RotateCcw, XCircle } from 'lucide-react';
import { useAppData } from '../../store/useAppData';
import { EmptyState } from '../ui/EmptyState';
import { Button } from '../ui/Button';

export function TrashView() {
  const { notes, restoreNote, deleteNoteForever } = useAppData();
  const trashedNotes = useMemo(() => notes.filter((n) => n.trashed), [notes]);

  const handlePermanentDelete = (id: string, title: string) => {
    if (window.confirm(`"${title || 'Başlıksız'}" kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`)) {
      deleteNoteForever(id);
    }
  };

  return (
    <div className="page trash-view">
      <div className="page-header">
        <div>
          <h1>Çöp Kutusu</h1>
          <p className="page-subtitle">Silinen notlar burada tutulur. Kalıcı silme geri alınamaz.</p>
        </div>
      </div>

      {trashedNotes.length === 0 ? (
        <EmptyState icon={<Trash2 size={28} />} title="Çöp kutusu boş" description="Sildiğin notlar burada görünür ve istediğinde geri getirebilirsin." />
      ) : (
        <section className="ui-card">
          <ul className="trash-list">
            {trashedNotes.map((n) => (
              <li key={n.id} className="trash-row">
                <div className="trash-row-info">
                  <span className="trash-row-title">{n.icon ? `${n.icon} ` : ''}{n.title || 'Başlıksız'}</span>
                  <span className="muted-line">{n.trashedAt ? new Date(n.trashedAt).toLocaleDateString('tr-TR') : ''}</span>
                </div>
                <div className="trash-row-actions">
                  <Button size="sm" variant="ghost" onClick={() => restoreNote(n.id)}><RotateCcw size={13} />Geri Getir</Button>
                  <Button size="sm" variant="danger" onClick={() => handlePermanentDelete(n.id, n.title)}><XCircle size={13} />Kalıcı Sil</Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <style>{`
        .trash-list { display: flex; flex-direction: column; gap: 2px; }
        .trash-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 4px; border-radius: var(--radius-sm); gap: 8px; }
        .trash-row:hover { background: var(--bg-card-hover); }
        .trash-row-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
        .trash-row-title { font-size: 13px; font-weight: 600; color: var(--text-primary); }
        .muted-line { font-size: 11px; color: var(--text-muted); }
        .trash-row-actions { display: flex; gap: 6px; flex-shrink: 0; }
      `}</style>
    </div>
  );
}
