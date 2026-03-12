import React from 'react';

export default function PillTabs({ tabs, activeId, onChange }) {
  return (
    <div className="flex flex-wrap gap-2 rounded-xl border border-border bg-surface p-2">
      {tabs.map((t) => {
        const active = t.id === activeId;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange?.(t.id)}
            className={
              `rounded-full px-4 py-2 text-sm font-semibold transition-all duration-300 ` +
              `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ` +
              (active
                ? 'bg-gradient-to-r from-primary to-primary2 text-white'
                : 'bg-bg/40 text-muted hover:bg-surface2 hover:text-text')
            }
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
