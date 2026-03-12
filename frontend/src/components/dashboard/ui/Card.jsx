import React from 'react';

export default function Card({
  as: Comp = 'div',
  className = '',
  hover = false,
  children,
  ...props
}) {
  const hoverStyles = hover
    ? 'transition-all duration-300 hover:scale-[1.02] hover:bg-surface2'
    : '';

  return (
    <Comp
      className={
        `rounded-xl border border-border bg-surface p-5 ${hoverStyles} ` +
        `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${className}`
      }
      {...props}
    >
      {children}
    </Comp>
  );
}
