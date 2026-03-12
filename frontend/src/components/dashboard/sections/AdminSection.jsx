import React, { useEffect, useState } from 'react';
import Reveal from '../ui/Reveal';
import Skeleton from '../ui/Skeleton';
import Card from '../ui/Card';
import { apiGet } from '../../../lib/api';

export default function AdminSection({ uiLoading }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [health, setHealth] = useState(null);
  const [events, setEvents] = useState([]);

  useEffect(() => {
    let mounted = true;

    const run = async () => {
      setLoading(true);
      setError('');
      try {
        const [h, a] = await Promise.all([apiGet('/admin/health'), apiGet('/admin/audit')]);
        if (!mounted) return;
        setHealth(h);
        setEvents(a?.events || []);
      } catch (e) {
        if (!mounted) return;
        setError(e?.message || 'Failed to load admin data');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    run();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <Reveal>
        <div>
          <div className="text-lg font-semibold text-text">Admin Monitor</div>
          <div className="mt-1 text-sm text-muted">System health, agent activity, and audit events.</div>
        </div>
      </Reveal>

      <Reveal>
        {uiLoading || loading ? (
          <Skeleton className="h-[220px]" />
        ) : error ? (
          <div className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-text">{error}</div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            <Card>
              <div className="text-sm font-semibold text-text">System Health</div>
              <div className="mt-3 space-y-1 text-sm text-muted">
                <div>Status: <span className="text-text font-semibold">{health?.status}</span></div>
                <div>Mongo: <span className="text-text font-semibold">{health?.mongo_connected ? 'connected' : 'disconnected'}</span></div>
              </div>
            </Card>

            <div className="lg:col-span-2 rounded-xl border border-border bg-surface p-5">
              <div className="text-sm font-semibold text-text">Recent Audit Events</div>
              <div className="mt-1 text-sm text-muted">Latest system actions for transparency.</div>

              <div className="mt-4 space-y-2">
                {events.length === 0 ? (
                  <div className="rounded-xl border border-border bg-bg/40 p-4 text-sm text-muted">No events.</div>
                ) : (
                  events.slice(0, 12).map((ev) => (
                    <div key={ev.id} className="rounded-xl border border-border bg-bg/40 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-semibold text-text">{ev.action}</div>
                        <div className="text-xs text-muted">{ev.created_at}</div>
                      </div>
                      {ev.actor_uuid ? <div className="mt-1 text-xs text-muted">Actor: {ev.actor_uuid}</div> : null}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Reveal>
    </div>
  );
}
