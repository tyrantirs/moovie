'use client';

import React, { useRef } from 'react';

interface PinInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
  autoFocus?: boolean;
  ariaLabel?: string;
}

export function PinInput({
  value,
  onChange,
  length = 4,
  disabled = false,
  autoFocus = false,
  ariaLabel = '4-digit PIN',
}: PinInputProps) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, index) => value[index] ?? '');

  const focusBox = (index: number) => {
    const target = Math.max(0, Math.min(index, length - 1));
    const input = inputsRef.current[target];
    input?.focus();
    input?.select();
  };

  const applyDigits = (index: number, raw: string) => {
    const numeric = raw.replace(/\D/g, '');
    if (!numeric) {
      if (index < value.length) {
        const next = value.slice(0, index) + value.slice(index + 1);
        onChange(next);
        focusBox(index);
      }
      return;
    }

    const next =
      index < value.length
        ? (value.slice(0, index) + numeric + value.slice(index + numeric.length)).slice(0, length)
        : (value + numeric).slice(0, length);
    onChange(next);
    focusBox(Math.min(index + numeric.length, length - 1));
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (!value.length) return;
      if (index < value.length) {
        const next = value.slice(0, index) + value.slice(index + 1);
        onChange(next);
        focusBox(index);
      } else {
        const next = value.slice(0, -1);
        onChange(next);
        focusBox(Math.min(next.length, length - 1));
      }
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focusBox(index - 1);
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const numeric = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!numeric) return;
    onChange(numeric);
    focusBox(Math.min(numeric.length, length - 1));
  };

  return (
    <div className="pin-input" role="group" aria-label={ariaLabel}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el;
          }}
          type="text"
          className="pin-input__box"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          aria-label={`${ariaLabel} digit ${index + 1}`}
          maxLength={1}
          disabled={disabled}
          autoFocus={autoFocus && index === 0}
          value={digit}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => applyDigits(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
        />
      ))}
    </div>
  );
}
