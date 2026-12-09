'use client';

import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  dismissible?: boolean;
  dismissOnBackdrop?: boolean;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function Dialog({
  open,
  onClose,
  title = '',
  size = 'md',
  dismissible = true,
  dismissOnBackdrop = true,
  header,
  footer,
  children,
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dismissible) {
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKeyDown);
      prevFocus?.focus();
    };
  }, [open, dismissible, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`lm-dialog lm-dialog--${size}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      onClick={(e) => {
        if (e.target === e.currentTarget && dismissOnBackdrop && dismissible) {
          onClose();
        }
      }}
    >
      <div className="lm-dialog__panel" ref={panelRef} tabIndex={-1}>
        {(title || header) && (
          <header className="lm-dialog__header">
            {header || (
              <h3 id={titleId} className="lm-dialog__title">
                {title}
              </h3>
            )}
            {dismissible && (
              <button
                type="button"
                className="lm-dialog__close"
                aria-label="Close dialog"
                onClick={onClose}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            )}
          </header>
        )}
        <div className="lm-dialog__body">{children}</div>
        {footer && <footer className="lm-dialog__footer">{footer}</footer>}
      </div>
    </div>,
    document.body
  );
}
