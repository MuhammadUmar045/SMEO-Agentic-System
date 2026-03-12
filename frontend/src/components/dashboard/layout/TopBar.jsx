import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, CheckCheck, Clock, Search, X } from 'lucide-react';
import { apiGet } from '../../../lib/api';

function Breadcrumbs({ items }) {
  const label = useMemo(() => {
    const safe = (items || []).filter(Boolean);
    if (safe.length === 0) return 'Home';
    return safe.join(' > ');
  }, [items]);

  return (
    <div className="min-w-0 text-sm font-medium text-muted">
      <span className="truncate">{label}</span>
    </div>
  );
}

/* ── Notification drawer ── */
function NotificationDrawer({ open, onClose, notifications, onMarkAllRead }) {
  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Overlay */}
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />
          {/* Drawer */}
          <motion.aside
            key="drawer"
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="fixed right-0 top-0 z-50 flex h-full w-80 flex-col border-l border-border bg-bg shadow-2xl"
            aria-label="Notifications"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div className="text-sm font-semibold text-text">Notifications</div>
              <div className="flex items-center gap-2">
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted transition hover:text-text"
                    title="Mark all read"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    All read
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg p-1 text-muted transition hover:bg-surface2 hover:text-text"
                  aria-label="Close notifications"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                  <CheckCheck className="h-10 w-10 text-success/60" />
                  <div className="text-sm text-muted">You're all caught up!</div>
                </div>
              ) : (
                <ul className="divide-y divide-border/30">
                  {notifications.map((n) => (
                    <li key={n.id} className="flex items-start gap-3 px-4 py-3 hover:bg-surface/50">
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          n.status === 'pending' ? 'bg-warning' : 'bg-success'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-text">{n.title}</div>
                        <div className="mt-0.5 line-clamp-2 text-xs text-muted">{n.text}</div>
                        <div className="mt-1 flex items-center gap-1 text-xs text-muted">
                          <Clock className="h-3 w-3" />
                          {n.created_at
                            ? new Date(n.created_at).toLocaleString()
                            : 'Just now'}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

/* ── Search dropdown ── */
function SearchDropdown({ results, visible, onSelect, loading }) {
  if (!visible) return null;
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.15 }}
          className="absolute left-0 top-full z-50 mt-1 w-full overflow-hidden rounded-xl border border-border bg-bg shadow-2xl"
        >
          {loading ? (
            <div className="flex items-center justify-center py-4 text-xs text-muted">Searching…</div>
          ) : results.length === 0 ? (
            <div className="py-4 text-center text-xs text-muted">No results found.</div>
          ) : (
            <ul>
              {results.map((r, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => onSelect(r)}
                    className="w-full px-4 py-2.5 text-left text-sm text-text transition hover:bg-surface/60"
                  >
                    {r.answer || r.label || r}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function TopBar({ breadcrumbs, notificationsCount = 0, onClearNotifications, onOmniSubmit }) {
  const [value, setValue] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const debounceRef = useRef(null);
  const searchRef = useRef(null);

  /* load pending approvals into notification drawer */
  const loadNotifications = useCallback(async () => {
    try {
      const data = await apiGet('/approvals?status=pending&limit=20');
      const items = Array.isArray(data?.approvals) ? data.approvals : Array.isArray(data) ? data : [];
      setNotifications(items);
    } catch {
      // no-op
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const openDrawer = () => {
    loadNotifications();
    setDrawerOpen(true);
  };

  const markAllRead = () => {
    setNotifications([]);
    onClearNotifications?.();
    setDrawerOpen(false);
  };

  /* debounced search */
  const handleSearchChange = (e) => {
    const v = e.target.value;
    setValue(v);
    clearTimeout(debounceRef.current);

    if (!v.trim()) {
      setShowDropdown(false);
      setSearchResults([]);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setSearchLoading(true);
      setShowDropdown(true);
      try {
        const data = await apiGet(`/planner/query?q=${encodeURIComponent(v.trim())}`);
        setSearchResults(data ? [data] : []);
      } catch {
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 300);
  };

  const handleSearchSelect = (result) => {
    onOmniSubmit?.(result.answer || value);
    setValue('');
    setShowDropdown(false);
  };

  /* close dropdown on outside click */
  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const bellCount = notifications.length || notificationsCount;

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
          <div className="hidden w-[220px] shrink-0 md:block">
            <Breadcrumbs items={breadcrumbs} />
          </div>

          <form
            ref={searchRef}
            className="relative min-w-0 flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = value.trim();
              if (!trimmed) return;
              setShowDropdown(false);
              onOmniSubmit?.(trimmed);
              setValue('');
            }}
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={value}
                onChange={handleSearchChange}
                onFocus={() => value.trim() && setShowDropdown(true)}
                placeholder="Ask AI COO to analyze profit or draft emails..."
                autoComplete="off"
                className="w-full rounded-xl border border-border bg-surface py-2.5 pl-10 pr-3 text-sm text-text placeholder:text-muted transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              />
            </div>
            <SearchDropdown
              results={searchResults}
              visible={showDropdown}
              loading={searchLoading}
              onSelect={handleSearchSelect}
            />
          </form>

          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm font-semibold text-text sm:flex">
              <span className="relative inline-flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success/60 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-success" />
              </span>
              <span>Agents Active</span>
            </div>

            <button
              type="button"
              onClick={openDrawer}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-muted transition-all duration-300 hover:bg-surface2 hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              aria-label={`Notifications${bellCount > 0 ? ` (${bellCount} pending)` : ''}`}
            >
              <Bell className="h-5 w-5" />
              {bellCount > 0 ? (
                <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-xs font-semibold text-white">
                  {bellCount}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </header>

      <NotificationDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        notifications={notifications}
        onMarkAllRead={markAllRead}
      />
    </>
  );
}
