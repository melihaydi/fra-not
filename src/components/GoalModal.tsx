import { useState } from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { useAppData } from '../store/useAppData';
import type { Goal, GoalMeasurement, GoalPeriod } from '../types';

export function GoalModal({ goal, onClose }: { goal?: Goal; onClose: () => void }) {
  const { addGoal, updateGoal, deleteGoal, projects } = useAppData();
  const isEditing = !!goal;

  const [title, setTitle] = useState(goal?.title ?? '');
  const [measurement, setMeasurement] = useState<GoalMeasurement>(goal?.measurement ?? 'numeric');
  const [target, setTarget] = useState(goal?.targetValue ?? 1);
  const [unit, setUnit] = useState(goal?.unit ?? 'adet');
  const [period, setPeriod] = useState<GoalPeriod>(goal?.period ?? 'daily');
  const [category, setCategory] = useState(goal?.category ?? 'Kişisel');
  const [projectId, setProjectId] = useState(goal?.projectId ?? '');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (isEditing && goal) {
      updateGoal(goal.id, { title, measurement, targetValue: target, unit, category, projectId: projectId || null });
    } else {
      addGoal({ title, measurement, targetValue: target, unit, period, category, projectId: projectId || null });
    }
    onClose();
  };

  return (
    <Modal title={isEditing ? 'Hedefi Düzenle' : 'Yeni Hedef'} onClose={onClose} width={460}>
      <form onSubmit={submit} className="add-task-form">
        <div className="form-group">
          <label>Hedef</label>
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Günde 2.5L su iç, 20 sayfa oku..." />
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
            <select value={period} onChange={(e) => setPeriod(e.target.value as GoalPeriod)} disabled={isEditing}>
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
            <input value={unit} onChange={(e) => setUnit(e.target.value)} />
          </div>
        </div>
        <div className="time-picker-row">
          <div className="form-group">
            <label>Kategori</label>
            <input value={category} onChange={(e) => setCategory(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Proje</label>
            <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value="">Yok</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
        </div>
        <div className="modal-footer-btns" style={{ justifyContent: isEditing ? 'space-between' : 'flex-end' }}>
          {isEditing && goal && <Button type="button" variant="danger" onClick={() => { deleteGoal(goal.id); onClose(); }}>Sil</Button>}
          <div style={{ display: 'flex', gap: 12 }}>
            <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
            <Button type="submit" variant="primary">{isEditing ? 'Kaydet' : 'Oluştur'}</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
