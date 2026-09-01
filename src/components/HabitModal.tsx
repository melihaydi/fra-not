import { useState } from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { useAppData } from '../store/useAppData';
import type { Habit, HabitRecurrence } from '../types';

const DAY_LABELS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

export function HabitModal({ habit, onClose }: { habit?: Habit; onClose: () => void }) {
  const { addHabit, updateHabit, deleteHabit, projects } = useAppData();
  const isEditing = !!habit;

  const [title, setTitle] = useState(habit?.title ?? '');
  const [recurrence, setRecurrence] = useState<HabitRecurrence>(habit?.recurrence ?? 'daily');
  const [days, setDays] = useState<number[]>(habit?.daysOfWeek ?? [1, 2, 3, 4, 5]);
  const [xpReward, setXpReward] = useState(habit?.xpReward ?? 20);
  const [projectId, setProjectId] = useState(habit?.projectId ?? '');

  const toggleDay = (d: number) => setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = { title, recurrence, daysOfWeek: recurrence === 'daily' ? undefined : days, xpReward, projectId: projectId || null };
    if (isEditing && habit) updateHabit(habit.id, payload);
    else addHabit(payload);
    onClose();
  };

  return (
    <Modal title={isEditing ? 'Alışkanlığı Düzenle' : 'Yeni Alışkanlık'} onClose={onClose} width={440}>
      <form onSubmit={submit} className="add-task-form">
        <div className="form-group">
          <label>Alışkanlık</label>
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Su iç, kitap oku, spor yap..." />
        </div>
        <div className="time-picker-row">
          <div className="form-group">
            <label>Tekrar</label>
            <select value={recurrence} onChange={(e) => setRecurrence(e.target.value as HabitRecurrence)}>
              <option value="daily">Her gün</option>
              <option value="weekly">Belirli günler</option>
            </select>
          </div>
          <div className="form-group">
            <label>XP Ödülü</label>
            <input type="number" min={0} value={xpReward} onChange={(e) => setXpReward(Number(e.target.value))} />
          </div>
        </div>
        {recurrence !== 'daily' && (
          <div className="form-group">
            <label>Günler</label>
            <div className="weekday-picker">
              {DAY_LABELS.map((label, idx) => (
                <button type="button" key={idx} className={`weekday-chip ${days.includes(idx) ? 'active' : ''}`} onClick={() => toggleDay(idx)}>{label}</button>
              ))}
            </div>
          </div>
        )}
        <div className="form-group">
          <label>Proje</label>
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">Yok</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="modal-footer-btns" style={{ justifyContent: isEditing ? 'space-between' : 'flex-end' }}>
          {isEditing && habit && <Button type="button" variant="danger" onClick={() => { deleteHabit(habit.id); onClose(); }}>Sil</Button>}
          <div style={{ display: 'flex', gap: 12 }}>
            <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
            <Button type="submit" variant="primary">{isEditing ? 'Kaydet' : 'Oluştur'}</Button>
          </div>
        </div>
        <style>{`
          .weekday-picker { display: flex; gap: 6px; flex-wrap: wrap; }
          .weekday-chip { border: 1px solid var(--border); background: var(--bg-card); color: var(--text-secondary); border-radius: var(--radius-sm); padding: 6px 10px; font-size: 11px; font-weight: 600; cursor: pointer; }
          .weekday-chip.active { background: var(--accent); border-color: var(--accent); color: #fff; }
        `}</style>
      </form>
    </Modal>
  );
}
