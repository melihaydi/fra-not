import React, { useEffect, useRef, useState } from 'react';

export interface DropdownItem {
  label: string;
  icon?: React.ReactNode;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
}

export type DropdownEntry = DropdownItem | 'separator';

export function Dropdown({
  trigger,
  items,
  align = 'right',
}: {
  trigger: React.ReactNode;
  items: DropdownEntry[];
  align?: 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="ui-dropdown" ref={ref}>
      <span onClick={() => setOpen((o) => !o)}>{trigger}</span>
      {open && (
        <div className={`ui-dropdown-menu ${align === 'left' ? 'left' : ''}`} role="menu">
          {items.map((entry, idx) =>
            entry === 'separator' ? (
              <div key={idx} className="ui-dropdown-separator" />
            ) : (
              <button
                key={entry.label}
                className={`ui-dropdown-item ${entry.danger ? 'danger' : ''}`}
                disabled={entry.disabled}
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  entry.onSelect();
                }}
              >
                {entry.icon}
                {entry.label}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
