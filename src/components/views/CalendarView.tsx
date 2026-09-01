import { useMemo, useState } from 'react';
import { Plus, ChevronLeft, ChevronRight, Clock, GripVertical } from 'lucide-react';
import { useAppData } from '../../store/useAppData';
import { EventModal } from '../EventModal';
import { TaskModal } from '../TaskModal';
import { Button } from '../ui/Button';
import { SegmentedControl } from '../ui/SegmentedControl';
import { EmptyState } from '../ui/EmptyState';
import { addDays, startOfWeek, todayISO, weekdayLabels } from '../../lib/date';
import type { CalendarEvent, Task } from '../../types';

type CalMode = 'month' | 'week' | 'day' | 'agenda';

const HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 06:00 - 23:00

function DayCard({ dateStr, eventsByDate, onSelectEvent }: { dateStr: string; eventsByDate: Record<string, CalendarEvent[]>; onSelectEvent: (e: CalendarEvent) => void }) {
  const dayEvents = eventsByDate[dateStr] ?? [];
  return (
    <div className="day-card">
      {HOURS.map((h) => {
        const hourEvents = dayEvents.filter((e) => (e.startTime ? parseInt(e.startTime) : -1) === h);
        if (hourEvents.length === 0) return null;
        return (
          <div key={h} className="day-hour-row">
            <span className="day-hour-label">{String(h).padStart(2, '0')}:00</span>
            <div className="day-hour-events">
              {hourEvents.map((e) => (
                <button key={e.id} className="day-event-chip" style={{ borderLeftColor: e.color || 'var(--accent)' }} onClick={() => onSelectEvent(e)}>
                  {e.startTime}–{e.endTime} · {e.title}
                </button>
              ))}
            </div>
          </div>
        );
      })}
      {dayEvents.length === 0 && <p className="muted-line" style={{ padding: '8px 4px' }}>Etkinlik yok.</p>}
    </div>
  );
}

export function CalendarView() {
  const { events, tasks, updateTask } = useAppData();
  const [mode, setMode] = useState<CalMode>('month');
  const [cursorDate, setCursorDate] = useState(todayISO());
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [creatingEventDate, setCreatingEventDate] = useState<string | null>(null);
  const [creatingTaskDate, setCreatingTaskDate] = useState<string | null>(null);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    events.forEach((e) => {
      (map[e.date] ??= []).push(e);
    });
    Object.values(map).forEach((list) => list.sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? '')));
    return map;
  }, [events]);

  const unscheduledTasks = useMemo(() => tasks.filter((t) => t.status !== 'done' && !t.dueDate), [tasks]);

  const scheduleTaskOnDate = (taskId: string, dateStr: string) => updateTask(taskId, { dueDate: dateStr });

  const [year, month] = cursorDate.split('-').map(Number);
  const monthNames = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

  const shiftCursor = (dir: 1 | -1) => {
    if (mode === 'month') {
      const d = new Date(year, month - 1 + dir, 1);
      setCursorDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`);
    } else if (mode === 'week') {
      setCursorDate(addDays(cursorDate, dir * 7));
    } else {
      setCursorDate(addDays(cursorDate, dir));
    }
  };

  const monthCells = useMemo(() => {
    const firstDayIndex = new Date(year, month - 1, 1).getDay();
    const startOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
    const totalDays = new Date(year, month, 0).getDate();
    const prevTotalDays = new Date(year, month - 1, 0).getDate();
    const cells: Date[] = [];
    for (let i = startOffset - 1; i >= 0; i--) cells.push(new Date(year, month - 2, prevTotalDays - i));
    for (let i = 1; i <= totalDays; i++) cells.push(new Date(year, month - 1, i));
    const remaining = 42 - cells.length;
    for (let i = 1; i <= remaining; i++) cells.push(new Date(year, month, i));
    return cells;
  }, [year, month]);

  const toISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  const weekDates = useMemo(() => {
    const start = startOfWeek(cursorDate);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [cursorDate]);

  const renderMonth = () => (
    <div className="calendar-panel ui-card">
      <div className="calendar-week-header">
        {weekdayLabels().map((d) => <div key={d} className="week-day-name">{d}</div>)}
      </div>
      <div className="calendar-grid-cells">
        {monthCells.map((date, idx) => {
          const dateStr = toISO(date);
          const isCurrentMonth = date.getMonth() === month - 1;
          const isToday = dateStr === todayISO();
          const isSelected = dateStr === selectedDate;
          const cellEvents = eventsByDate[dateStr] ?? [];
          return (
            <div
              key={idx}
              className={`calendar-cell ${isCurrentMonth ? '' : 'outside-month'} ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''} ${dragOverDate === dateStr ? 'drag-over' : ''}`}
              onClick={() => setSelectedDate(dateStr)}
              onDragOver={(e) => { e.preventDefault(); setDragOverDate(dateStr); }}
              onDragLeave={() => setDragOverDate((d) => (d === dateStr ? null : d))}
              onDrop={(e) => {
                e.preventDefault();
                const taskId = e.dataTransfer.getData('text/task-id');
                if (taskId) scheduleTaskOnDate(taskId, dateStr);
                setDragOverDate(null);
              }}
            >
              <div className="cell-day-num">{date.getDate()}</div>
              <div className="cell-events-list">
                {cellEvents.slice(0, 3).map((e) => (
                  <div key={e.id} className="cell-event-badge" style={{ borderLeftColor: e.color || 'var(--accent)' }} onClick={(ev) => { ev.stopPropagation(); setEditingEvent(e); }}>
                    {e.startTime && <span className="cell-event-time">{e.startTime}</span>}
                    <span>{e.title}</span>
                  </div>
                ))}
                {cellEvents.length > 3 && <div className="cell-events-more">+{cellEvents.length - 3} daha</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderWeek = () => (
    <div className="week-grid">
      {weekDates.map((d) => (
        <div key={d} className="week-day-col ui-card">
          <div className="week-day-col-header">
            <span>{new Date(d).toLocaleDateString('tr-TR', { weekday: 'short' })}</span>
            <span className={d === todayISO() ? 'week-day-num today' : 'week-day-num'}>{Number(d.split('-')[2])}</span>
          </div>
          <DayCard dateStr={d} eventsByDate={eventsByDate} onSelectEvent={setEditingEvent} />
        </div>
      ))}
    </div>
  );

  const renderDay = () => (
    <div className="ui-card" style={{ maxWidth: 480 }}>
      <h3 style={{ marginBottom: 12 }}>{new Date(cursorDate).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
      <DayCard dateStr={cursorDate} eventsByDate={eventsByDate} onSelectEvent={setEditingEvent} />
    </div>
  );

  const renderAgenda = () => {
    const upcoming = events.filter((e) => e.date >= todayISO()).sort((a, b) => a.date.localeCompare(b.date) || (a.startTime ?? '').localeCompare(b.startTime ?? ''));
    const grouped = new Map<string, CalendarEvent[]>();
    upcoming.forEach((e) => {
      if (!grouped.has(e.date)) grouped.set(e.date, []);
      grouped.get(e.date)!.push(e);
    });
    if (upcoming.length === 0) return <EmptyState icon={<Clock size={26} />} title="Yaklaşan etkinlik yok" />;
    return (
      <div className="agenda-list">
        {[...grouped.entries()].map(([date, list]) => (
          <div key={date} className="ui-card agenda-day-group">
            <h4>{new Date(date).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</h4>
            {list.map((e) => (
              <button key={e.id} className="agenda-row" onClick={() => setEditingEvent(e)}>
                <span className="agenda-row-time">{e.startTime ?? 'Tüm gün'}</span>
                <span>{e.title}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="page calendar-view">
      <div className="page-header">
        <div>
          <h1>Takvim</h1>
          <p className="page-subtitle">Etkinliklerini planla ve görevlerini zamanla.</p>
        </div>
        <div className="page-header-actions">
          <SegmentedControl options={[{ value: 'month', label: 'Ay' }, { value: 'week', label: 'Hafta' }, { value: 'day', label: 'Gün' }, { value: 'agenda', label: 'Ajanda' }]} value={mode} onChange={setMode} />
          <Button variant="primary" onClick={() => setCreatingEventDate(selectedDate)}><Plus size={15} />Etkinlik</Button>
        </div>
      </div>

      {mode !== 'agenda' && (
        <div className="calendar-nav">
          <button className="nav-btn" onClick={() => shiftCursor(-1)}><ChevronLeft size={16} /></button>
          <span className="calendar-nav-label">
            {mode === 'month' && `${monthNames[month - 1]} ${year}`}
            {mode === 'week' && `${weekDates[0]} → ${weekDates[6]}`}
            {mode === 'day' && cursorDate}
          </span>
          <button className="nav-btn" onClick={() => shiftCursor(1)}><ChevronRight size={16} /></button>
          <button className="nav-btn-today" onClick={() => { setCursorDate(todayISO()); setSelectedDate(todayISO()); }}>Bugün</button>
        </div>
      )}

      <div className="calendar-body">
        <div className="calendar-main">
          {mode === 'month' && renderMonth()}
          {mode === 'week' && renderWeek()}
          {mode === 'day' && renderDay()}
          {mode === 'agenda' && renderAgenda()}
        </div>

        <aside className="calendar-side ui-card">
          {mode === 'month' && (
            <>
              <div className="card-header"><h2>{new Date(selectedDate).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}</h2></div>
              <div className="day-detail-actions">
                <Button size="sm" variant="secondary" onClick={() => setCreatingEventDate(selectedDate)}><Plus size={13} />Etkinlik</Button>
                <Button size="sm" variant="secondary" onClick={() => setCreatingTaskDate(selectedDate)}><Plus size={13} />Görev</Button>
              </div>
              <DayCard dateStr={selectedDate} eventsByDate={eventsByDate} onSelectEvent={setEditingEvent} />
            </>
          )}

          <div className="unscheduled-rail">
            <div className="section-label" style={{ marginBottom: 8 }}>Zamanlanmamış Görevler ({unscheduledTasks.length})</div>
            {unscheduledTasks.length === 0 ? (
              <p className="muted-line">Hepsi zamanlanmış.</p>
            ) : (
              <div className="unscheduled-list">
                {unscheduledTasks.map((t: Task) => (
                  <div key={t.id} className="unscheduled-task-chip" draggable onDragStart={(e) => e.dataTransfer.setData('text/task-id', t.id)}>
                    <GripVertical size={12} className="text-muted" />
                    <span>{t.title}</span>
                  </div>
                ))}
              </div>
            )}
            <p className="muted-line drag-hint">Takvime sürükleyerek zamanla.</p>
          </div>
        </aside>
      </div>

      {editingEvent && <EventModal event={editingEvent} onClose={() => setEditingEvent(null)} />}
      {creatingEventDate && <EventModal defaultDate={creatingEventDate} onClose={() => setCreatingEventDate(null)} />}
      {creatingTaskDate && <TaskModal defaultStatus="inbox" defaultDueDate={creatingTaskDate} onClose={() => setCreatingTaskDate(null)} />}

      <style>{`
        .calendar-nav { display: flex; align-items: center; gap: 10px; }
        .nav-btn { background: var(--bg-card); border: 1px solid var(--border); color: var(--text-primary); padding: 6px; border-radius: var(--radius-sm); cursor: pointer; display: flex; }
        .nav-btn:hover { border-color: var(--accent); }
        .nav-btn-today { background: var(--bg-card); border: 1px solid var(--border); color: var(--text-primary); padding: 6px 12px; border-radius: var(--radius-sm); font-size: 12px; font-weight: 600; cursor: pointer; }
        .calendar-nav-label { font-size: 14px; font-weight: 700; font-family: var(--font-display); min-width: 160px; }

        .calendar-body { display: grid; grid-template-columns: 1fr 300px; gap: var(--space-4); flex: 1; min-height: 0; align-items: start; }
        .calendar-main { min-width: 0; }
        .calendar-side { display: flex; flex-direction: column; gap: var(--space-3); max-height: 640px; overflow-y: auto; }

        .calendar-panel { padding: var(--space-4); }
        .calendar-week-header { display: grid; grid-template-columns: repeat(7, 1fr); text-align: center; font-weight: 700; font-size: 11.5px; color: var(--text-muted); padding-bottom: 8px; border-bottom: 1px solid var(--border); }
        .week-day-name { padding: 4px 0; }
        .calendar-grid-cells { display: grid; grid-template-columns: repeat(7, 1fr); grid-template-rows: repeat(6, minmax(70px, 1fr)); gap: 4px; margin-top: 8px; }
        .calendar-cell { background: rgba(255,255,255,0.015); border: 1px solid rgba(255,255,255,0.04); border-radius: var(--radius-sm); padding: 6px; cursor: pointer; display: flex; flex-direction: column; gap: 3px; transition: all 0.15s ease; }
        .calendar-cell:hover { background: var(--bg-card-hover); }
        .calendar-cell.outside-month { opacity: 0.3; }
        .calendar-cell.selected { border-color: var(--accent); background: var(--accent-bg); }
        .calendar-cell.drag-over { border-color: var(--accent); background: var(--accent-bg); }
        .calendar-cell.today .cell-day-num { background: linear-gradient(135deg, var(--accent), var(--accent-light)); color: #fff; width: 20px; height: 20px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
        .cell-day-num { font-size: 11.5px; font-weight: 600; color: var(--text-secondary); }
        .cell-events-list { display: flex; flex-direction: column; gap: 2px; overflow: hidden; }
        .cell-event-badge { border-left: 2px solid; background: rgba(255,255,255,0.02); padding: 1px 4px; font-size: 9px; border-radius: 2px; display: flex; gap: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .cell-event-time { font-weight: 700; opacity: 0.8; }
        .cell-events-more { font-size: 8px; font-weight: 700; color: var(--text-muted); }

        .week-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: var(--space-2); }
        .week-day-col { padding: var(--space-2); min-height: 260px; }
        .week-day-col-header { display: flex; flex-direction: column; align-items: center; gap: 2px; font-size: 11px; color: var(--text-muted); margin-bottom: 8px; text-transform: capitalize; }
        .week-day-num { font-size: 13px; font-weight: 700; color: var(--text-primary); }
        .week-day-num.today { color: var(--accent-light); }

        .day-card { display: flex; flex-direction: column; gap: 6px; }
        .day-hour-row { display: flex; gap: 8px; }
        .day-hour-label { font-size: 10px; color: var(--text-muted); width: 34px; flex-shrink: 0; padding-top: 4px; }
        .day-hour-events { display: flex; flex-direction: column; gap: 4px; flex: 1; }
        .day-event-chip { text-align: left; background: var(--bg-app); border: none; border-left: 3px solid; border-radius: 4px; padding: 5px 8px; font-size: 11px; color: var(--text-primary); cursor: pointer; }
        .day-event-chip:hover { background: var(--bg-card-hover); }

        .day-detail-actions { display: flex; gap: 6px; }

        .unscheduled-rail { border-top: 1px solid var(--border); padding-top: var(--space-3); margin-top: auto; }
        .unscheduled-list { display: flex; flex-direction: column; gap: 6px; max-height: 220px; overflow-y: auto; }
        .unscheduled-task-chip { display: flex; align-items: center; gap: 6px; background: var(--bg-app); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 6px 8px; font-size: 12px; color: var(--text-primary); cursor: grab; }
        .drag-hint { margin-top: 6px; }

        .agenda-list { display: flex; flex-direction: column; gap: var(--space-3); }
        .agenda-day-group h4 { font-size: 13px; margin-bottom: 8px; text-transform: capitalize; }
        .agenda-row { width: 100%; display: flex; align-items: center; gap: 10px; background: transparent; border: none; padding: 7px 4px; border-radius: var(--radius-sm); cursor: pointer; color: var(--text-primary); font-size: 13px; text-align: left; }
        .agenda-row:hover { background: var(--bg-card-hover); }
        .agenda-row-time { width: 56px; flex-shrink: 0; font-size: 11px; color: var(--text-muted); font-weight: 600; }

        @media (max-width: 1150px) {
          .calendar-body { grid-template-columns: 1fr; }
          .calendar-side { max-height: none; }
          .week-grid { grid-template-columns: 1fr; }
          .calendar-grid-cells { grid-template-rows: repeat(6, minmax(56px, 1fr)); }
        }
      `}</style>
    </div>
  );
}
