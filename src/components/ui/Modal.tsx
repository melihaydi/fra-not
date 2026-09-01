import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { IconButton } from './Button';

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  width = 480,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  width?: number;
}) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content fade-in" style={{ width }} role="dialog" aria-modal="true" aria-label={title}>
        <div className="ui-modal-header">
          <div>
            <h3>{title}</h3>
            {subtitle && <p className="modal-subtitle" style={{ margin: '4px 0 0' }}>{subtitle}</p>}
          </div>
          <IconButton aria-label="Kapat" className="ui-modal-close" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}
