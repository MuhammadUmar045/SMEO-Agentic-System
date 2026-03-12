import React, { useCallback, useRef } from 'react';

export default function RippleButton({
  as: Comp = 'button',
  className = '',
  children,
  onPointerDown,
  onClick,
  disabled,
  ...props
}) {
  const hostRef = useRef(null);

  const spawnRipple = useCallback((event) => {
    const host = hostRef.current;
    if (!host) return;

    const rect = host.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.1;
    const x = event.clientX - rect.left - size / 2;
    const y = event.clientY - rect.top - size / 2;

    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;

    host.appendChild(ripple);

    window.setTimeout(() => {
      ripple.remove();
    }, 560);
  }, []);

  const handlePointerDown = useCallback(
    (e) => {
      if (disabled) return;
      spawnRipple(e);
      onPointerDown?.(e);
    },
    [disabled, onPointerDown, spawnRipple]
  );

  return (
    <Comp
      ref={hostRef}
      onPointerDown={handlePointerDown}
      onClick={onClick}
      disabled={disabled}
      className={
        `relative overflow-hidden select-none transition-all duration-300 ease-in-out active:scale-[0.98] ${
          disabled ? 'opacity-60 cursor-not-allowed' : ''
        } ${className}`
      }
      {...props}
    >
      {children}
    </Comp>
  );
}
