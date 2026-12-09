import React from 'react';

interface MoovieLogoProps {
  fill?: string;
  className?: string;
}

export function MoovieLogo({ fill = 'currentColor', className }: MoovieLogoProps) {
  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.5rem',
        color: fill,
      }}
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M0 6.6977V5.3023C0 3.8958 0.55814 2.5473 1.55277 1.5528C2.54739 0.5582 3.89581 0 5.30233 0H8.97042L5.62158 6.6977H0ZM10.8435 0H17.3425L13.9937 6.6977H7.4947L10.8435 0ZM19.2033 0.0246C20.4234 0.1407 21.5721 0.6787 22.4472 1.5527C23.4419 2.5473 24 3.8958 24 5.3023V6.6977H15.8668L19.2033 0.0246ZM24 8.3721V18.6977C24 20.1042 23.4419 21.4527 22.4472 22.4472C21.4526 23.4419 20.1041 24 18.6977 24H5.30233C3.89581 24 2.54735 23.4419 1.55277 22.4472C0.558183 21.4526 0 20.1042 0 18.6977V8.3721H6.14956H14.5217H24ZM10.1503 11.7064C9.71723 11.4731 9.19481 11.4842 8.77286 11.7366C8.35091 11.9888 8.09302 12.4432 8.09302 12.9343V18.8797C8.09302 19.3708 8.35091 19.8252 8.77286 20.0774C9.19481 20.3297 9.71723 20.3409 10.1503 20.1076L15.6703 17.1361C16.1224 16.8927 16.4037 16.4206 16.4037 15.907C16.4037 15.3935 16.1224 14.9213 15.6703 14.678L10.1503 11.7064Z"
          fill="currentColor"
        />
      </svg>
      <span
        style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 700,
          fontSize: '1.35rem',
          letterSpacing: '-0.03em',
          lineHeight: 1,
        }}
      >
        moovie
      </span>
    </span>
  );
}
