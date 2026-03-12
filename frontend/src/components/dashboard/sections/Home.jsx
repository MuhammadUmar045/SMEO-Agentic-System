import React, { useEffect, useMemo, useState } from 'react';
import { TrendingUp, AlertTriangle, CheckCircle2 } from 'lucide-react';
import PlannerWidget from './PlannerWidget';
import { apiGet, apiPost } from '../../../lib/api';

function MetricCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4 transition-all duration-300 hover:scale-[1.02] hover:bg-surface2">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-text">{title}</div>
          <div className="mt-1 text-2xl font-semibold text-text">{value}</div>
          <div className="mt-1 text-sm text-muted">{subtitle}</div>
        </div>
        <div className="rounded-xl border border-border bg-bg/40 p-2 text-primary2">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

export default function Home({ onToast, token, latestAi }) {
  const [approvals, setApprovals] = useState([]);
  const [approvalsLoading, setApprovalsLoading] = useState(false);
  const [approvalsError, setApprovalsError] = useState('');
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState('');
  const [finance, setFinance] = useState(null);
  const [inventory, setInventory] = useState(null);

  const loadApprovals = async () => {
    if (!token) return;
    setApprovalsLoading(true);
    setApprovalsError('');
    try {
      const res = await apiGet('/approvals');
      setApprovals((res?.approvals || []).filter((a) => (a?.status || 'pending') === 'pending'));
    } catch (e) {
      setApprovalsError(e?.message || 'Failed to load approvals');
    } finally {
      setApprovalsLoading(false);
    }
  };

  const loadReporting = async () => {
    if (!token) return;
    setReportLoading(true);
    setReportError('');
    try {
      const [f, inv] = await Promise.all([apiGet('/finance/summary'), apiGet('/inventory/alerts')]);
      setFinance(f);
      setInventory(inv);
    } catch (e) {
      setReportError(e?.message || 'Failed to load reporting');
    } finally {
      setReportLoading(false);
    }
  };

  useEffect(() => {
    loadApprovals();
    loadReporting();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const metrics = useMemo(
    () => [
      {
        key: 'finance',
        title: 'Finance',
        value: finance?.profit_loss?.net_profit != null ? `Net Profit: $${finance.profit_loss.net_profit}` : 'Net Profit: —',
        subtitle:
          finance?.profit_loss?.net_margin != null
            ? `Net margin: ${Math.round(finance.profit_loss.net_margin * 100)}%`
            : 'Cash flow and P/L snapshot',
        icon: TrendingUp,
      },
      {
        key: 'inventory',
        title: 'Inventory',
        value: `Low Stock Alerts: ${(inventory?.alerts || []).length} Items`,
        subtitle: inventory?.summary || 'Action recommended',
        icon: AlertTriangle,
      },
      {
        key: 'system',
        title: 'System',
        value: 'Uptime: 99.8%',
        subtitle: 'Healthy',
        icon: CheckCircle2,
      },
    ],
    [finance?.profit_loss?.net_margin, finance?.profit_loss?.net_profit, inventory?.alerts, inventory?.summary]
  );

  return (
    <div className="space-y-6">
      <PlannerWidget />

      {latestAi?.answer ? (
        <section className="rounded-xl border border-border bg-surface p-5">
          <div className="text-lg font-semibold text-text">Latest Planner Response</div>
          <div className="mt-1 text-sm text-muted">From your top search prompt.</div>
          <div className="mt-4 rounded-xl border border-border bg-bg/40 p-4 text-sm text-text">
            {latestAi.answer}
          </div>
        </section>
      ) : null}

      <section className="rounded-xl border border-border bg-surface p-5">
        <div className="text-lg font-semibold text-text">Pending Human Approvals</div>
        <div className="mt-1 text-sm text-muted">Critical decisions require your explicit approval.</div>

        <div className="mt-4 space-y-3">
          {!token ? (
            <div className="rounded-xl border border-border bg-bg/40 p-4 text-sm text-muted">
              Sign in to view approvals.
            </div>
          ) : approvalsLoading ? (
            <div className="rounded-xl border border-border bg-bg/40 p-4 text-sm text-muted">
              Loading approvals…
            </div>
          ) : approvalsError ? (
            <div className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-text">
              {approvalsError}
            </div>
          ) : approvals.length === 0 ? (
            <div className="rounded-xl border border-border bg-bg/40 p-4 text-sm text-muted">
              No pending approvals.
            </div>
          ) : (
            approvals.map((item) => (
              <div key={item.id} className="rounded-xl border border-border bg-bg/40 p-4 transition-all duration-300 hover:scale-[1.02]">
                <div className="text-sm font-semibold text-text">Approval Request</div>
                <div className="mt-2 text-sm text-muted">{item.text}</div>

                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await apiPost(`/approvals/${item.id}/approve`);
                        onToast?.({ variant: 'success', title: 'Approved', message: 'The Planner will execute this action.' });
                        await loadApprovals();
                      } catch (e) {
                        onToast?.({ variant: 'warning', title: 'Approve failed', message: e?.message || 'Request failed' });
                      }
                    }}
                    className="inline-flex items-center justify-center rounded-xl bg-success px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-success/90"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await apiPost(`/approvals/${item.id}/reject`);
                        onToast?.({ variant: 'warning', title: 'Rejected', message: 'The Planner will adjust the plan.' });
                        await loadApprovals();
                      } catch (e) {
                        onToast?.({ variant: 'warning', title: 'Reject failed', message: e?.message || 'Request failed' });
                      }
                    }}
                    className="inline-flex items-center justify-center rounded-xl bg-danger px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-danger/90"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-surface p-5">
        <div className="text-lg font-semibold text-text">Analytics & Reporting</div>
        <div className="mt-1 text-sm text-muted">Cross-module summary generated from your operational data.</div>

        <div className="mt-4">
          {!token ? (
            <div className="rounded-xl border border-border bg-bg/40 p-4 text-sm text-muted">Sign in to view reports.</div>
          ) : reportLoading ? (
            <div className="rounded-xl border border-border bg-bg/40 p-4 text-sm text-muted">Loading report…</div>
          ) : reportError ? (
            <div className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-text">{reportError}</div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-border bg-bg/40 p-4">
                <div className="text-sm font-semibold text-text">Finance Summary</div>
                <div className="mt-2 text-sm text-muted">{finance?.summary || '—'}</div>
              </div>
              <div className="rounded-xl border border-border bg-bg/40 p-4">
                <div className="text-sm font-semibold text-text">Inventory Summary</div>
                <div className="mt-2 text-sm text-muted">{inventory?.summary || '—'}</div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        {metrics.map((m) => (
          <MetricCard key={m.key} title={m.title} value={m.value} subtitle={m.subtitle} icon={m.icon} />
        ))}
      </section>
    </div>
  );
}
