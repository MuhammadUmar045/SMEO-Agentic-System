import React, { useEffect, useState } from 'react';
import Reveal from '../ui/Reveal';
import Skeleton from '../ui/Skeleton';
import Card from '../ui/Card';
import { apiGet } from '../../../lib/api';

export default function FinanceSection({ uiLoading }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    let mounted = true;

    const run = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await apiGet('/finance/summary');
        if (!mounted) return;
        setData(res);
      } catch (e) {
        if (!mounted) return;
        setError(e?.message || 'Failed to load finance summary');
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
          <div className="text-lg font-semibold text-text">Finance Intelligence</div>
          <div className="mt-1 text-sm text-muted">Profit/Loss summaries and forecasts with explainable insights.</div>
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
              <div className="text-sm font-semibold text-text">Profit & Loss</div>
              <div className="mt-3 space-y-1 text-sm text-muted">
                <div>Revenue: <span className="text-text font-semibold">${data?.profit_loss?.revenue}</span></div>
                <div>Expenses: <span className="text-text font-semibold">${data?.profit_loss?.expenses}</span></div>
                <div>Net Profit: <span className="text-text font-semibold">${data?.profit_loss?.net_profit}</span></div>
              </div>
            </Card>

            <Card>
              <div className="text-sm font-semibold text-text">Cash Flow</div>
              <div className="mt-3 space-y-1 text-sm text-muted">
                <div>Cash In: <span className="text-text font-semibold">${data?.cashflow?.cash_in}</span></div>
                <div>Cash Out: <span className="text-text font-semibold">${data?.cashflow?.cash_out}</span></div>
                <div>Net Cashflow: <span className="text-text font-semibold">${data?.cashflow?.net_cashflow}</span></div>
              </div>
            </Card>

            <Card>
              <div className="text-sm font-semibold text-text">Forecast</div>
              <div className="mt-3 space-y-1 text-sm text-muted">
                <div>Next month revenue: <span className="text-text font-semibold">${data?.forecast?.next_month_revenue}</span></div>
                <div>Next month expenses: <span className="text-text font-semibold">${data?.forecast?.next_month_expenses}</span></div>
                <div>Risk: <span className="text-text font-semibold">{data?.forecast?.risk}</span></div>
              </div>
            </Card>
          </div>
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
