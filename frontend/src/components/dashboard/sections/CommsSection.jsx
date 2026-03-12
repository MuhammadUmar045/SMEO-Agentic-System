import React, { useEffect, useState } from 'react';
import Reveal from '../ui/Reveal';
import Skeleton from '../ui/Skeleton';
import RippleButton from '../ui/RippleButton';
import { apiGet, apiPost } from '../../../lib/api';

export default function CommsSection({ uiLoading, onToast }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [drafts, setDrafts] = useState([]);
  const [approvingId, setApprovingId] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiGet('/comms/drafts');
      setDrafts(res?.drafts || []);
    } catch (e) {
      setError(e?.message || 'Failed to load drafts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const approve = async (id) => {
    setApprovingId(id);
    try {
      await apiPost(`/comms/drafts/${id}/approve`);
      onToast?.({ variant: 'success', title: 'Approved', message: 'Draft approved.' });
      await load();
    } catch (e) {
      onToast?.({ variant: 'warning', title: 'Approval failed', message: e?.message || 'Failed to approve draft' });
    } finally {
      setApprovingId('');
    }
  };

  return (
    <div className="space-y-6">
      <Reveal>
        <div>
          <div className="text-lg font-semibold text-text">Customer Comms</div>
          <div className="mt-1 text-sm text-muted">AI-generated drafts for customer engagement (human-approved).</div>
        </div>
      </Reveal>

      <Reveal>
        {uiLoading || loading ? (
          <Skeleton className="h-[220px]" />
        ) : error ? (
          <div className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-text">{error}</div>
        ) : (
          <div className="rounded-xl border border-border bg-surface p-5">
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-text">Drafts</div>
                <div className="mt-1 text-sm text-muted">Review and approve before sending.</div>
              </div>
              <div className="text-xs font-semibold text-primary2">{drafts.length} drafts</div>
            </div>

            <div className="mt-4 space-y-3">
              {drafts.length === 0 ? (
                <div className="rounded-xl border border-border bg-bg/40 p-4 text-sm text-muted">No drafts.</div>
              ) : (
                drafts.map((d) => (
                  <div key={d.id} className="rounded-xl border border-border bg-bg/40 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-semibold text-text">{d.subject || 'Draft message'}</div>
                      <div className="text-xs font-semibold text-muted">{d.status}</div>
                    </div>
                    <div className="mt-2 text-sm text-muted">To: {d.to}</div>
                    <div className="mt-3 whitespace-pre-wrap text-sm text-text">{d.body}</div>

                    {d.status === 'draft' ? (
                      <div className="mt-4">
                        <RippleButton
                          type="button"
                          disabled={approvingId === d.id}
                          onClick={() => approve(d.id)}
                          className="rounded-xl bg-primary/20 px-4 py-2.5 text-sm font-semibold text-text hover:bg-primary/25 border border-primary/30"
                        >
                          {approvingId === d.id ? 'Approving…' : 'Approve Draft'}
                        </RippleButton>
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Reveal>
    </div>
  );
}
