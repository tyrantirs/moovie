import React from 'react';

interface TooltipProps {
  label?: string;
  placement?: 'top' | 'bottom' | 'left' | 'right';
  children: React.ReactNode;
}

export function Tooltip({ label = '', placement = 'top', children }: TooltipProps) {
  return (
    <span className={`lm-tooltip lm-tooltip--${placement}`}>
      {children}
      {label && (
        <span className="lm-tooltip__bubble" role="tooltip">
          {label}
        </span>
      )}
    </span>
  );
}
