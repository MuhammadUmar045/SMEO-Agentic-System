import React, { useEffect, useState } from 'react';
import Reveal from '../ui/Reveal';
import Skeleton from '../ui/Skeleton';
import Card from '../ui/Card';
import { apiGet } from '../../../lib/api';

function SeverityPill({ value }) {
  const v = (value || '').toLowerCase();
  const cls =
    v === 'high'
      ? 'border-danger/30 bg-danger/10 text-text'
      : v === 'medium'
        ? 'border-warning/30 bg-warning/10 text-text'
        : 'border-border/40 bg-surface/10 text-muted';

  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${cls}`}>
      {value || 'low'}
    </span>
  );
}

export default function InventorySection({ uiLoading }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    let mounted = true;

    const run = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await apiGet('/inventory/alerts');
        if (!mounted) return;
        setData(res);
      } catch (e) {
        if (!mounted) return;
        setError(e?.message || 'Failed to load inventory alerts');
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
          <div className="text-lg font-semibold text-text">Inventory Optimization</div>
          <div className="mt-1 text-sm text-muted">Low-stock alerts and AI-generated reorder recommendations.</div>
        </div>
      </Reveal>

      <Reveal>
        {uiLoading || loading ? (
          <Skeleton className="h-[220px]" />
        ) : error ? (
          <div className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-text">{error}</div>
        ) : (
          <Card>
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-text">Reorder Alerts</div>
                <div className="mt-1 text-sm text-muted">Items below reorder point.</div>
              </div>
              <div className="text-xs font-semibold text-primary2">{(data?.alerts || []).length} alerts</div>
            </div>

            <div className="mt-4 space-y-3">
              {(data?.alerts || []).length === 0 ? (
                <div className="rounded-xl border border-border bg-bg/40 p-4 text-sm text-muted">No alerts.</div>
              ) : (
                (data?.alerts || []).map((a) => (
                  <div key={a.sku} className="rounded-xl border border-border bg-bg/40 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-semibold text-text">{a.sku} — {a.name}</div>
                      <SeverityPill value={a.severity} />
                    </div>
                    <div className="mt-2 grid gap-2 text-sm text-muted sm:grid-cols-3">
                      <div>On hand: <span className="text-text font-semibold">{a.on_hand}</span></div>
                      <div>Reorder point: <span className="text-text font-semibold">{a.reorder_point}</span></div>
                      <div>Recommended reorder: <span className="text-text font-semibold">{a.recommended_reorder}</span></div>
                    </div>
                    {a.note ? <div className="mt-2 text-sm text-muted">{a.note}</div> : null}
                  </div>
                ))
              )}
            </div>
          </Card>
        )}
      </Reveal>

      {!uiLoading && !loading && !error && data?.summary ? (
        <Reveal>
          <div className="rounded-xl border border-border bg-surface p-5">
            <div className="text-sm font-semibold text-text">AI Summary</div>
            <div className="mt-2 text-sm text-muted">{data.summary}</div>
          </div>
        </Reveal>
      ) : null}
    </div>
  );
}
