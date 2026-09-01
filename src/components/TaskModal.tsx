import { useState } from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { useAppData } from '../store/useAppData';
import { XP_REWARDS } from '../lib/xp';
import type { Task, TaskPriority, TaskStatus } from '../types';

const STATUS_LABEL: Record<TaskStatus, string> = {
  inbox: 'Gelen Kutusu',
  today: 'Bugün',
  in_progress: 'Devam Ediyor',
  waiting: 'Bekliyor',
  done: 'Tamamlandı',
};

export function TaskModal({
  task,
  defaultStatus = 'inbox',
  defaultDueDate,
  onClose,
}: {
  task?: Task;
  defaultStatus?: TaskStatus;
  defaultDueDate?: string;
  onClose: () => void;
}) {
  const { addTask, updateTask, setTaskStatus, deleteTask, projects, notes, goals } = useAppData();
  const isEditing = !!task;

  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? 'medium');
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? defaultStatus);
  const [dueDate, setDueDate] = useState(task?.dueDate ?? defaultDueDate ?? '');
  const [startDate, setStartDate] = useState(task?.startDate ?? '');
  const [time, setTime] = useState(task?.time ?? '');
  const [projectId, setProjectId] = useState(task?.projectId ?? '');
  const [noteId, setNoteId] = useState(task?.noteId ?? '');
  const [goalId, setGoalId] = useState(task?.goalId ?? '');
  const [tagsText, setTagsText] = useState((task?.tags ?? []).join(', '));
  const [xpReward, setXpReward] = useState(task?.xpReward ?? XP_REWARDS.taskByPriority[priority]);
  const [xpTouched, setXpTouched] = useState(isEditing);

  const handlePriorityChange = (p: TaskPriority) => {
    setPriority(p);
    if (!xpTouched) setXpReward(XP_REWARDS.taskByPriority[p]);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const tags = tagsText.split(',').map((t) => t.trim()).filter(Boolean);

    if (isEditing && task) {
      updateTask(task.id, {
        title,
        description,
        priority,
        dueDate: dueDate || undefined,
        startDate: startDate || undefined,
        time: time || undefined,
        projectId: projectId || null,
        noteId: noteId || null,
        goalId: goalId || null,
        tags,
        xpReward,
      });
      if (status !== task.status) setTaskStatus(task.id, status);
    } else {
      addTask({
        title,
        description,
        priority,
        status,
        dueDate: dueDate || undefined,
        startDate: startDate || undefined,
        time: time || undefined,
        projectId: projectId || null,
        noteId: noteId || null,
        goalId: goalId || null,
        tags,
        xpReward,
      });
    }
    onClose();
  };

  const handleDelete = () => {
    if (task) deleteTask(task.id);
    onClose();
  };

  return (
    <Modal title={isEditing ? 'Görevi Düzenle' : 'Yeni Görev'} onClose={onClose} width={520}>
      <form onSubmit={submit} className="add-task-form">
        <div className="form-group">
          <label>Başlık</label>
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Görevin adı..." />
        </div>

        <div className="form-group">
          <label>Açıklama</label>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Detaylar..." />
        </div>

        <div className="time-picker-row">
          <div className="form-group">
            <label>Öncelik</label>
            <select value={priority} onChange={(e) => handlePriorityChange(e.target.value as TaskPriority)}>
              <option value="critical">Kritik</option>
              <option value="high">Yüksek</option>
              <option value="medium">Orta</option>
              <option value="low">Düşük</option>
            </select>
          </div>
          {isEditing && (
            <div className="form-group">
              <label>Durum</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
                {(Object.keys(STATUS_LABEL) as TaskStatus[]).map((s) => (
                  <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="time-picker-row">
          <div className="form-group">
            <label>Başlangıç Tarihi</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Bitiş / Teslim Tarihi</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
        </div>

        <div className="time-picker-row">
          <div className="form-group">
            <label>Saat</label>
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
          <div className="form-group">
            <label>XP Ödülü</label>
            <input type="number" min={0} value={xpReward} onChange={(e) => { setXpTouched(true); setXpReward(Number(e.target.value)); }} />
          </div>
        </div>

        <div className="time-picker-row">
          <div className="form-group">
            <label>Proje</label>
            <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value="">Yok</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>İlişkili Hedef</label>
            <select value={goalId} onChange={(e) => setGoalId(e.target.value)}>
              <option value="">Yok</option>
              {goals.filter((g) => !g.archived).map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label>İlişkili Not</label>
          <select value={noteId} onChange={(e) => setNoteId(e.target.value)}>
            <option value="">Yok</option>
            {notes.filter((n) => !n.trashed).map((n) => <option key={n.id} value={n.id}>{n.title || 'Başlıksız'}</option>)}
          </select>
        </div>

        <div className="form-group">
          <label>Etiketler (virgülle ayır)</label>
          <input value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="finans, araştırma..." />
        </div>

        <div className="modal-footer-btns" style={{ justifyContent: isEditing ? 'space-between' : 'flex-end' }}>
          {isEditing && <Button type="button" variant="danger" onClick={handleDelete}>Sil</Button>}
          <div style={{ display: 'flex', gap: 12 }}>
            <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
            <Button type="submit" variant="primary">{isEditing ? 'Kaydet' : 'Oluştur'}</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
