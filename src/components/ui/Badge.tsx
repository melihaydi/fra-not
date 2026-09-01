import React from 'react';
import type { TaskPriority } from '../../types';

type Tone = 'default' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

export function Badge({ tone = 'default', children, className = '' }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={`ui-badge ui-badge-${tone} ${className}`.trim()}>{children}</span>;
}

const PRIORITY_LABEL: Record<TaskPriority, string> = {
  critical: 'Kritik',
  high: 'Yüksek',
  medium: 'Orta',
  low: 'Düşük',
};

const PRIORITY_TONE: Record<TaskPriority, Tone> = {
  critical: 'danger',
  high: 'warning',
  medium: 'info',
  low: 'default',
};

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <span className={`ui-badge ui-badge-${PRIORITY_TONE[priority]}`}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: `var(--priority-${priority})`, display: 'inline-block' }} />
      {PRIORITY_LABEL[priority]}
    </span>
  );
}
