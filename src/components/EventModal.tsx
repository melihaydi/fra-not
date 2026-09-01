import { useState } from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { useAppData } from '../store/useAppData';
import type { CalendarEvent } from '../types';

const COLORS = ['var(--accent)', 'var(--accent-orange)', 'var(--accent-blue)', 'var(--accent-green)', 'var(--accent-red)'];

export function EventModal({ event, defaultDate, onClose }: { event?: CalendarEvent; defaultDate?: string; onClose: () => void }) {
  const { addEvent, updateEvent, deleteEvent, projects, tasks, notes } = useAppData();
  const isEditing = !!event;

  const [title, setTitle] = useState(event?.title ?? '');
  const [description, setDescription] = useState(event?.description ?? '');
  const [date, setDate] = useState(event?.date ?? defaultDate ?? '');
  const [startTime, setStartTime] = useState(event?.startTime ?? '09:00');
  const [endTime, setEndTime] = useState(event?.endTime ?? '10:00');
  const [allDay, setAllDay] = useState(event?.allDay ?? false);
  const [color, setColor] = useState(event?.color ?? 'var(--accent)');
  const [reminderMinutes, setReminderMinutes] = useState(event?.reminderMinutes ?? 0);
  const [projectId, setProjectId] = useState(event?.projectId ?? '');
  const [taskId, setTaskId] = useState(event?.taskId ?? '');
  const [noteId, setNoteId] = useState(event?.noteId ?? '');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    const payload = {
      title,
      description,
      date,
      startTime: allDay ? undefined : startTime,
      endTime: allDay ? undefined : endTime,
      allDay,
      color,
      reminderMinutes: reminderMinutes || null,
      projectId: projectId || null,
      taskId: taskId || null,
      noteId: noteId || null,
    };
    if (isEditing && event) updateEvent(event.id, payload);
    else addEvent(payload);
    onClose();
  };

  return (
    <Modal title={isEditing ? 'Etkinliği Düzenle' : 'Etkinlik Ekle'} onClose={onClose} width={480}>
      <form onSubmit={submit} className="add-task-form">
        <div className="form-group">
          <label>Etkinlik Adı</label>
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Toplantı, randevu..." />
        </div>
        <div className="form-group">
          <label>Açıklama</label>
          <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="time-picker-row">
          <div className="form-group">
            <label>Tarih</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="checkbox-label" style={{ marginTop: 20 }}>
              <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
              <span>Tüm gün</span>
            </label>
          </div>
        </div>
        {!allDay && (
          <div className="time-picker-row">
            <div className="form-group">
              <label>Başlangıç</label>
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Bitiş</label>
              <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
          </div>
        )}
        <div className="time-picker-row">
          <div className="form-group">
            <label>Proje</label>
            <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value="">Yok</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Hatırlatma</label>
            <select value={reminderMinutes ?? 0} onChange={(e) => setReminderMinutes(Number(e.target.value))}>
              <option value={0}>Yok</option>
              <option value={10}>10 dakika önce</option>
              <option value={30}>30 dakika önce</option>
              <option value={60}>1 saat önce</option>
              <option value={1440}>1 gün önce</option>
            </select>
          </div>
        </div>
        <div className="time-picker-row">
          <div className="form-group">
            <label>İlişkili Görev</label>
            <select value={taskId} onChange={(e) => setTaskId(e.target.value)}>
              <option value="">Yok</option>
              {tasks.filter((t) => t.status !== 'done').map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>İlişkili Not</label>
            <select value={noteId} onChange={(e) => setNoteId(e.target.value)}>
              <option value="">Yok</option>
              {notes.filter((n) => !n.trashed).map((n) => <option key={n.id} value={n.id}>{n.title || 'Başlıksız'}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group">
          <label>Etiket Rengi</label>
          <div className="color-selector">
            {COLORS.map((c) => (
              <button key={c} type="button" className={`color-btn-dot ${color === c ? 'selected' : ''}`} style={{ backgroundColor: c }} onClick={() => setColor(c)} />
            ))}
          </div>
        </div>
        <div className="modal-footer-btns" style={{ justifyContent: isEditing ? 'space-between' : 'flex-end' }}>
          {isEditing && event && <Button type="button" variant="danger" onClick={() => { deleteEvent(event.id); onClose(); }}>Sil</Button>}
          <div style={{ display: 'flex', gap: 12 }}>
            <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
            <Button type="submit" variant="primary">{isEditing ? 'Kaydet' : 'Oluştur'}</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
