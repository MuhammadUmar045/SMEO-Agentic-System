import React from 'react';

export default function Skeleton({ className = '' }) {
  return (
    <div
      className={
        `relative overflow-hidden rounded-xl bg-surface/10 ${className}`
      }
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.18),transparent)] bg-[length:200%_100%] animate-shimmer" />
    </div>
  );
}
