import React, { useMemo } from 'react';
import {
  Brain,
  LayoutDashboard,
  Landmark,
  Boxes,
  MessagesSquare,
  ShieldAlert,
  LogOut,
  Bot,
  Network,
  CreditCard,
  Settings,
} from 'lucide-react';

function NavButton({ active, icon: Icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        `group flex w-full items-center gap-3 rounded-lg border px-2.5 py-2 text-left text-[13px] font-semibold ` +
        `transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ` +
        (active
          ? 'border-primary/45 bg-gradient-to-r from-primary/10 to-primary2/10 text-text ring-1 ring-primary/20 shadow-sm'
          : 'border-transparent bg-transparent text-muted hover:border-border hover:bg-bg/40 hover:text-text')
      }
    >
      <span
        className={
          `inline-flex h-8 w-8 items-center justify-center rounded-lg border bg-bg/40 ` +
          (active ? 'border-primary/35 text-primary2' : 'border-border text-muted group-hover:text-text')
        }
        aria-hidden="true"
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="hidden truncate md:inline">{label}</span>
      <span className="sr-only">{label}</span>
    </button>
  );
}

export default function Sidebar({ activeId, onNavigate, userRole = 'owner', onLogout }) {
  const items = useMemo(
    () => {
      const base = [
      { id: 'home', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'ai', label: 'AI Assistant', icon: Bot },
      { id: 'planner', label: 'Planner', icon: Network },
      { id: 'finance', label: 'Finance Intelligence', icon: Landmark },
      { id: 'inventory', label: 'Inventory Optimization', icon: Boxes },
      { id: 'comms', label: 'Customer Comms', icon: MessagesSquare },
      { id: 'overview', label: 'Subscription', icon: CreditCard },
      { id: 'settings', label: 'Settings', icon: Settings },
      ];

      if (userRole === 'admin') {
        base.push({ id: 'admin', label: 'Admin Monitor', icon: ShieldAlert });
      }

      return base;
    },
    [userRole]
  );

  return (
    <aside className="fixed inset-y-0 left-0 z-40 flex w-16 flex-col border-r border-border bg-surface md:w-64 overflow-y-auto">
      <div className="flex items-center gap-3 px-3 py-4 md:px-5 md:py-5">
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-primary2">
          <Brain className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 hidden md:block">
          <div className="truncate text-sm font-semibold text-text">AI COO System</div>
          <div className="truncate text-xs text-muted">Command Center</div>
        </div>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-3 md:px-4 md:pb-4">
        <div className="space-y-2">
          {items.map((item) => (
            <NavButton
              key={item.id}
              active={activeId === item.id}
              icon={item.icon}
              label={item.label}
              onClick={() => onNavigate(item.id)}
            />
          ))}
        </div>
      </nav>

      <div className="mt-auto border-t border-border p-2 pb-3 md:p-4">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-bg/40 px-2 py-2 text-sm text-muted transition-all duration-300 hover:bg-surface2 hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 md:px-3"
          aria-label="Logout"
          title="Logout"
        >
          <LogOut className="h-4 w-4 flex-shrink-0" />
          <span className="hidden md:inline font-medium">Logout</span>
        </button>
      </div>
    </aside>
  );
}
