import React, { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { useAppData } from '../store/useAppData';
import { useNavigation } from '../store/useNavigation';
import { parseQuickAddText } from '../lib/nlp';
import { todayISO } from '../lib/date';
import type { TaskPriority, GoalMeasurement, GoalPeriod, HabitRecurrence } from '../types';

const KIND_TITLES: Record<string, string> = {
  task: 'Yeni Görev',
  note: 'Yeni Not',
  event: 'Yeni Etkinlik',
  goal: 'Yeni Hedef',
  habit: 'Yeni Alışkanlık',
  project: 'Yeni Proje',
};

export const QuickAddModal: React.FC = () => {
  const { quickAdd, closeQuickAdd } = useNavigation();
  if (!quickAdd) return null;
  return (
    <Modal title={KIND_TITLES[quickAdd]} onClose={closeQuickAdd} width={460}>
      {quickAdd === 'task' && <TaskForm />}
      {quickAdd === 'note' && <NoteForm />}
      {quickAdd === 'event' && <EventForm />}
      {quickAdd === 'goal' && <GoalForm />}
      {quickAdd === 'habit' && <HabitForm />}
      {quickAdd === 'project' && <ProjectForm />}
    </Modal>
  );
};

function TaskForm() {
  const { addTask, projects } = useAppData();
  const { closeQuickAdd, navigate } = useNavigation();
  const [text, setText] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [projectId, setProjectId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [time, setTime] = useState('');

  const parsed = useMemo(() => parseQuickAddText(text), [text]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed.title.trim()) return;
    const task = addTask({
      title: parsed.title,
      priority,
      projectId: projectId || null,
      dueDate: dueDate || parsed.date,
      time: time || parsed.time,
      status: (dueDate || parsed.date) === todayISO() ? 'today' : 'inbox',
    });
    closeQuickAdd();
    navigate('tasks', { taskId: task.id });
  };

  return (
    <form onSubmit={submit} className="add-task-form">
      <div className="form-group">
        <label>Görev</label>
        <input autoFocus placeholder='"TKC analizi Cuma saat 14:00" gibi yazabilirsin' value={text} onChange={(e) => setText(e.target.value)} required />
        {(parsed.date || parsed.time) && (
          <div className="nlp-hint">
            <Sparkles size={12} />
            <span>
              Algılandı: {parsed.date ?? '—'} {parsed.time ? `· ${parsed.time}` : ''}
            </span>
          </div>
        )}
      </div>
      <div className="time-picker-row">
        <div className="form-group">
          <label>Öncelik</label>
          <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
            <option value="critical">Kritik</option>
            <option value="high">Yüksek</option>
            <option value="medium">Orta</option>
            <option value="low">Düşük</option>
          </select>
        </div>
        <div className="form-group">
          <label>Proje</label>
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">Yok</option>
            {projects.filter((p) => p.status === 'active').map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="time-picker-row">
        <div className="form-group">
          <label>Tarih (isteğe bağlı)</label>
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Saat (isteğe bağlı)</label>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
      </div>
      <div className="modal-footer-btns">
        <Button type="button" variant="secondary" onClick={closeQuickAdd}>İptal</Button>
        <Button type="submit" variant="primary">Oluştur</Button>
      </div>
    </form>
  );
}

function NoteForm() {
  const { addNote, updateNote } = useAppData();
  const { closeQuickAdd, navigate } = useNavigation();
  const [title, setTitle] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const note = addNote(null, null);
    if (title.trim()) updateNote(note.id, { title: title.trim() });
    closeQuickAdd();
    navigate('notes', { noteId: note.id });
  };

  return (
    <form onSubmit={submit} className="add-task-form">
      <div className="form-group">
        <label>Başlık</label>
        <input autoFocus placeholder="Sayfa başlığı..." value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <p className="modal-subtitle" style={{ margin: 0 }}>Sayfa açılınca başlığı ve içeriği düzenleyebilirsin.</p>
      <div className="modal-footer-btns">
        <Button type="button" variant="secondary" onClick={closeQuickAdd}>İptal</Button>
        <Button type="submit" variant="primary">Oluştur</Button>
      </div>
    </form>
  );
}

function EventForm() {
  const { addEvent, projects } = useAppData();
  const { closeQuickAdd, navigate } = useNavigation();
  const [text, setText] = useState('');
  const [date, setDate] = useState(todayISO());
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [projectId, setProjectId] = useState('');

  const parsed = useMemo(() => parseQuickAddText(text), [text]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed.title.trim()) return;
    addEvent({
      title: parsed.title,
      date: parsed.date ?? date,
      startTime: parsed.time ?? startTime,
      endTime,
      projectId: projectId || null,
    });
    closeQuickAdd();
    navigate('calendar');
  };

  return (
    <form onSubmit={submit} className="add-task-form">
      <div className="form-group">
        <label>Etkinlik</label>
        <input autoFocus placeholder='"Yatırım toplantısı yarın saat 14:00"' value={text} onChange={(e) => setText(e.target.value)} required />
        {(parsed.date || parsed.time) && (
          <div className="nlp-hint">
            <Sparkles size={12} />
            <span>Algılandı: {parsed.date ?? '—'} {parsed.time ? `· ${parsed.time}` : ''}</span>
          </div>
        )}
      </div>
      <div className="time-picker-row">
        <div className="form-group">
          <label>Tarih</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Proje</label>
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">Yok</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      </div>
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
      <div className="modal-footer-btns">
        <Button type="button" variant="secondary" onClick={closeQuickAdd}>İptal</Button>
        <Button type="submit" variant="primary">Oluştur</Button>
      </div>
    </form>
  );
}

function GoalForm() {
  const { addGoal } = useAppData();
  const { closeQuickAdd, navigate } = useNavigation();
  const [title, setTitle] = useState('');
  const [measurement, setMeasurement] = useState<GoalMeasurement>('numeric');
  const [target, setTarget] = useState(1);
  const [unit, setUnit] = useState('adet');
  const [period, setPeriod] = useState<GoalPeriod>('daily');
  const [category, setCategory] = useState('Kişisel');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addGoal({ title, measurement, targetValue: target, unit, period, category });
    closeQuickAdd();
    navigate('goals');
  };

  return (
    <form onSubmit={submit} className="add-task-form">
      <div className="form-group">
        <label>Hedef</label>
        <input autoFocus placeholder="Günde 2.5L su iç, 20 sayfa oku..." value={title} onChange={(e) => setTitle(e.target.value)} required />
      </div>
      <div className="time-picker-row">
        <div className="form-group">
          <label>Ölçüm Türü</label>
          <select value={measurement} onChange={(e) => setMeasurement(e.target.value as GoalMeasurement)}>
            <option value="numeric">Sayısal</option>
            <option value="percentage">Yüzde</option>
            <option value="checkbox">Onay Kutusu</option>
            <option value="duration">Süre</option>
            <option value="count">Sayaç</option>
          </select>
        </div>
        <div className="form-group">
          <label>Periyot</label>
          <select value={period} onChange={(e) => setPeriod(e.target.value as GoalPeriod)}>
            <option value="daily">Günlük</option>
            <option value="weekly">Haftalık</option>
            <option value="monthly">Aylık</option>
            <option value="longterm">Uzun Vadeli</option>
          </select>
        </div>
      </div>
      <div className="time-picker-row">
        <div className="form-group">
          <label>Hedef Değer</label>
          <input type="number" min={1} value={target} onChange={(e) => setTarget(Number(e.target.value))} />
        </div>
        <div className="form-group">
          <label>Birim</label>
          <input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Litre, sayfa, saat..." />
        </div>
      </div>
      <div className="form-group">
        <label>Kategori</label>
        <input value={category} onChange={(e) => setCategory(e.target.value)} />
      </div>
      <div className="modal-footer-btns">
        <Button type="button" variant="secondary" onClick={closeQuickAdd}>İptal</Button>
        <Button type="submit" variant="primary">Oluştur</Button>
      </div>
    </form>
  );
}

function HabitForm() {
  const { addHabit } = useAppData();
  const { closeQuickAdd, navigate } = useNavigation();
  const [title, setTitle] = useState('');
  const [recurrence, setRecurrence] = useState<HabitRecurrence>('daily');
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);

  const dayLabels = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

  const toggleDay = (d: number) => setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addHabit({ title, recurrence, daysOfWeek: recurrence === 'daily' ? undefined : days });
    closeQuickAdd();
    navigate('habits');
  };

  return (
    <form onSubmit={submit} className="add-task-form">
      <div className="form-group">
        <label>Alışkanlık</label>
        <input autoFocus placeholder="Su iç, kitap oku, spor yap..." value={title} onChange={(e) => setTitle(e.target.value)} required />
      </div>
      <div className="form-group">
        <label>Tekrar</label>
        <select value={recurrence} onChange={(e) => setRecurrence(e.target.value as HabitRecurrence)}>
          <option value="daily">Her gün</option>
          <option value="weekly">Belirli günler</option>
        </select>
      </div>
      {recurrence !== 'daily' && (
        <div className="form-group">
          <label>Günler</label>
          <div className="weekday-picker">
            {dayLabels.map((label, idx) => (
              <button type="button" key={idx} className={`weekday-chip ${days.includes(idx) ? 'active' : ''}`} onClick={() => toggleDay(idx)}>
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="modal-footer-btns">
        <Button type="button" variant="secondary" onClick={closeQuickAdd}>İptal</Button>
        <Button type="submit" variant="primary">Oluştur</Button>
      </div>
      <style>{`
        .weekday-picker { display: flex; gap: 6px; flex-wrap: wrap; }
        .weekday-chip {
          border: 1px solid var(--border);
          background: var(--bg-card);
          color: var(--text-secondary);
          border-radius: var(--radius-sm);
          padding: 6px 10px;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
        }
        .weekday-chip.active { background: var(--accent); border-color: var(--accent); color: #fff; }
      `}</style>
    </form>
  );
}

function ProjectForm() {
  const { addProject } = useAppData();
  const { closeQuickAdd, navigate } = useNavigation();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('var(--accent)');

  const colors = ['var(--accent)', 'var(--accent-orange)', 'var(--accent-blue)', 'var(--accent-green)', 'var(--accent-red)'];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const project = addProject({ name, description, color });
    closeQuickAdd();
    navigate('projects', { projectId: project.id });
  };

  return (
    <form onSubmit={submit} className="add-task-form">
      <div className="form-group">
        <label>Proje Adı</label>
        <input autoFocus placeholder="BIST Araştırması..." value={name} onChange={(e) => setName(e.target.value)} required />
      </div>
      <div className="form-group">
        <label>Açıklama</label>
        <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="form-group">
        <label>Renk</label>
        <div className="color-selector">
          {colors.map((c) => (
            <button key={c} type="button" className={`color-btn-dot ${color === c ? 'selected' : ''}`} style={{ backgroundColor: c }} onClick={() => setColor(c)} />
          ))}
        </div>
      </div>
      <div className="modal-footer-btns">
        <Button type="button" variant="secondary" onClick={closeQuickAdd}>İptal</Button>
        <Button type="submit" variant="primary">Oluştur</Button>
      </div>
    </form>
  );
}
