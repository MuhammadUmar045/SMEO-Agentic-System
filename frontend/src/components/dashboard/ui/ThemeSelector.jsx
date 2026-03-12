import React from 'react';
import { Laptop2, Moon, Sun } from 'lucide-react';
import Card from './Card';

function ThemeCard({ id, title, description, icon: Icon, selected, onSelect }) {
  return (
    <Card
      as="button"
      type="button"
      hover
      onClick={() => onSelect?.(id)}
      className={
        `w-full text-left ` +
        (selected
          ? 'border-text ring-1 ring-text/15'
          : 'border-border')
      }
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-text">{title}</div>
          <div className="mt-1 text-sm text-muted">{description}</div>
        </div>

        <div
          className={
            `inline-flex h-10 w-10 items-center justify-center rounded-xl border bg-bg/40 ` +
            (selected ? 'border-text text-text' : 'border-border text-muted')
          }
          aria-hidden="true"
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      {selected ? (
        <div className="mt-4 h-1.5 w-full rounded-full bg-gradient-to-r from-primary to-primary2" aria-hidden="true" />
      ) : (
        <div className="mt-4 h-1.5 w-full rounded-full bg-border" aria-hidden="true" />
      )}
    </Card>
  );
}

export default function ThemeSelector({ value, onChange }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <ThemeCard
        id="light"
        title="Light"
        description="Bright and clean UI."
        icon={Sun}
        selected={value === 'light'}
        onSelect={onChange}
      />
      <ThemeCard
        id="dark"
        title="Dark"
        description="Very dark, modern style."
        icon={Moon}
        selected={value === 'dark'}
        onSelect={onChange}
      />
      <ThemeCard
        id="system"
        title="System"
        description="Match your OS setting."
        icon={Laptop2}
        selected={value === 'system'}
        onSelect={onChange}
      />
    </div>
  );
}
