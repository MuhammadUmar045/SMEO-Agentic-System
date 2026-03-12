import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, Clock, Download, Key, Link2, Moon, Shield, ShieldCheck, Trash2, Zap } from 'lucide-react';
import Reveal from '../ui/Reveal';
import Card from '../ui/Card';
import PillTabs from '../ui/PillTabs';
import ThemeSelector from '../ui/ThemeSelector';
import ProfileSection from './ProfileSection';
import { apiFetch } from '../../../lib/api';

/* ── shared toggle ── */
function Toggle({ checked, onChange, label, description, icon: Icon }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border/40 bg-surface/10 text-primary2">
            <Icon className="h-4 w-4" />
          </span>
        )}
        <div>
          <div className="text-sm font-medium text-text">{label}</div>
          {description && <div className="mt-0.5 text-xs text-muted">{description}</div>}
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
          checked ? 'border-primary/40 bg-primary/25' : 'border-border/40 bg-surface/10'
        }`}
      >
        <span className="sr-only">Toggle {label}</span>
        <span
          className={`inline-block h-5 w-5 transform rounded-full shadow transition-all duration-300 ${
            checked ? 'translate-x-5 bg-primary2' : 'translate-x-0.5 bg-surface/60'
          }`}
        />
      </button>
    </div>
  );
}

/* ── Notifications tab ── */
function NotificationsTab({ pushToast }) {
  const [prefs, setPrefs] = useState({
    email_approvals: true,
    email_finance: false,
    inapp_approvals: true,
    inapp_inventory: true,
    inapp_comms: false,
  });
  const [saving, setSaving] = useState(false);

  const flip = (key) => setPrefs((p) => ({ ...p, [key]: !p[key] }));

  const save = useCallback(async () => {
    setSaving(true);
    try {
      await apiFetch('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ preferences: prefs }),
      });
      pushToast?.({ variant: 'success', title: 'Preferences saved' });
    } catch (err) {
      pushToast?.({ variant: 'warning', title: err.message || 'Save failed' });
    } finally {
      setSaving(false);
    }
  }, [prefs, pushToast]);

  return (
    <Card>
      <div className="text-sm font-semibold text-text">Notification Preferences</div>
      <div className="mt-1 text-xs text-muted">Choose how and when you hear from us.</div>

      <div className="mt-4 divide-y divide-border/30">
        <div className="pb-1 text-xs font-semibold uppercase tracking-wider text-muted">Email</div>
        <Toggle checked={prefs.email_approvals} onChange={() => flip('email_approvals')} label="Approval requests" description="Email me when an action needs your review" icon={Bell} />
        <Toggle checked={prefs.email_finance} onChange={() => flip('email_finance')} label="Finance alerts" description="Weekly finance summary and anomaly alerts" icon={Zap} />
      </div>

      <div className="mt-4 divide-y divide-border/30">
        <div className="pb-1 text-xs font-semibold uppercase tracking-wider text-muted">In-app</div>
        <Toggle checked={prefs.inapp_approvals} onChange={() => flip('inapp_approvals')} label="Pending approvals" description="Bell notifications for queued actions" icon={Bell} />
        <Toggle checked={prefs.inapp_inventory} onChange={() => flip('inapp_inventory')} label="Inventory alerts" description="Low-stock and reorder notifications" icon={Zap} />
        <Toggle checked={prefs.inapp_comms} onChange={() => flip('inapp_comms')} label="Comms drafts ready" description="When the Comms agent prepares new drafts" icon={Bell} />
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={save}
          className="rounded-xl border border-primary/30 bg-primary/15 px-4 py-2 text-sm font-semibold text-primary2 transition hover:bg-primary/25 disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save preferences'}
        </button>
      </div>
    </Card>
  );
}

/* ── Security tab ── */
function SecurityTab({ user, pushToast }) {
  const [sessions] = useState([
    { id: 'cur', label: 'Current session', device: 'Chrome on Windows', active: true, time: 'Now' },
  ]);

  const lastLogin = useMemo(() => {
    if (!user?.last_login) return 'Unknown';
    try {
      return new Date(user.last_login).toLocaleString();
    } catch {
      return 'Unknown';
    }
  }, [user?.last_login]);

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-success" />
          <div>
            <div className="text-sm font-semibold text-text">Account Security</div>
            <div className="mt-0.5 text-xs text-muted">
              Last login: <span className="text-text">{lastLogin}</span>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex items-center gap-3">
          <Key className="h-5 w-5 text-primary2" />
          <div>
            <div className="text-sm font-semibold text-text">Two-Factor Authentication</div>
            <div className="mt-0.5 text-xs text-muted">Add an extra layer of security to your account.</div>
          </div>
          <span className="ml-auto rounded-full border border-border/40 bg-surface/10 px-2 py-0.5 text-xs text-muted">
            Coming soon
          </span>
        </div>
      </Card>

      <Card>
        <div className="mb-3 text-sm font-semibold text-text">Active Sessions</div>
        <div className="space-y-2">
          {sessions.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-border/30 bg-surface/5 px-4 py-3">
              <div className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${s.active ? 'bg-success' : 'bg-muted'}`} />
                <div>
                  <div className="text-sm text-text">{s.device}</div>
                  <div className="text-xs text-muted">{s.time}</div>
                </div>
              </div>
              {s.active && (
                <span className="rounded-full border border-success/30 bg-success/10 px-2 py-0.5 text-xs text-success">
                  Active
                </span>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ── Data & Privacy tab ── */
function DataPrivacyTab({ pushToast }) {
  const [exporting, setExporting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');

  const handleExport = async () => {
    setExporting(true);
    try {
      const data = await apiFetch('/auth/me');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'my-account-data.json';
      a.click();
      URL.revokeObjectURL(url);
      pushToast?.({ variant: 'success', title: 'Data exported' });
    } catch (err) {
      pushToast?.({ variant: 'warning', title: err.message || 'Export failed' });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-start gap-3">
          <Download className="mt-0.5 h-5 w-5 text-primary2" />
          <div className="flex-1">
            <div className="text-sm font-semibold text-text">Export Your Data</div>
            <div className="mt-0.5 text-xs text-muted">Download a copy of your account data as JSON.</div>
          </div>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="rounded-xl border border-primary/30 bg-primary/15 px-3 py-1.5 text-xs font-semibold text-primary2 transition hover:bg-primary/25 disabled:opacity-50"
          >
            {exporting ? 'Exporting…' : 'Export'}
          </button>
        </div>
      </Card>

      <Card>
        <div className="flex items-start gap-3">
          <Trash2 className="mt-0.5 h-5 w-5 text-danger" />
          <div className="flex-1">
            <div className="text-sm font-semibold text-text">Delete Account</div>
            <div className="mt-0.5 text-xs text-muted">
              Permanently remove your account and all data. This cannot be undone.
            </div>
            <div className="mt-3">
              <input
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                placeholder='Type "DELETE" to confirm'
                className="w-full rounded-xl border border-border/40 bg-surface/10 px-3 py-2 text-sm text-text placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40"
              />
            </div>
            <motion.div
              animate={{ opacity: deleteConfirm === 'DELETE' ? 1 : 0.35 }}
              className="mt-2"
            >
              <button
                type="button"
                disabled={deleteConfirm !== 'DELETE'}
                onClick={() => pushToast?.({ variant: 'warning', title: 'Account deletion is disabled in this environment.' })}
                className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-1.5 text-xs font-semibold text-danger transition hover:bg-danger/20 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Delete account
              </button>
            </motion.div>
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ── Integrations tab ── */
const INTEGRATIONS = [
  { id: 'slack', name: 'Slack', desc: 'Receive agent alerts via Slack', icon: '💬', connected: false },
  { id: 'stripe', name: 'Stripe', desc: 'Sync invoices and payment data', icon: '💳', connected: false },
  { id: 'xero', name: 'Xero', desc: 'Two-way accounting sync', icon: '📊', connected: false },
];

function IntegrationsTab({ pushToast }) {
  const [connections, setConnections] = useState(
    Object.fromEntries(INTEGRATIONS.map((i) => [i.id, i.connected]))
  );

  return (
    <Card>
      <div className="text-sm font-semibold text-text">Connected Services</div>
      <div className="mt-1 text-xs text-muted">Manage third-party integrations.</div>
      <div className="mt-4 space-y-3">
        {INTEGRATIONS.map((int) => (
          <div key={int.id} className="flex items-center justify-between gap-3 rounded-xl border border-border/30 bg-surface/5 px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="text-xl" aria-hidden="true">{int.icon}</span>
              <div>
                <div className="text-sm font-medium text-text">{int.name}</div>
                <div className="text-xs text-muted">{int.desc}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setConnections((prev) => ({ ...prev, [int.id]: !prev[int.id] }));
                pushToast?.({ variant: 'info', title: connections[int.id] ? `${int.name} disconnected` : `${int.name} — coming soon` });
              }}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                connections[int.id]
                  ? 'border-success/30 bg-success/10 text-success hover:bg-success/20'
                  : 'border-border/40 bg-surface/10 text-muted hover:text-text'
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              {connections[int.id] ? 'Connected' : 'Connect'}
            </button>
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ── Main component ── */
export default function SettingsSection({
  theme, setTheme, resolvedTheme,
  user, token, uiLoading,
  onUserUpdated, pushToast,
  initialTab,
}) {
  const [activeTab, setActiveTab] = useState(initialTab || 'profile');

  const tabs = useMemo(
    () => [
      { id: 'profile', label: 'Profile' },
      { id: 'appearance', label: 'Appearance' },
      { id: 'notifications', label: 'Notifications' },
      { id: 'security', label: 'Security' },
      { id: 'integrations', label: 'Integrations' },
      { id: 'privacy', label: 'Data & Privacy' },
    ],
    []
  );

  return (
    <div className="space-y-6">
      <Reveal>
        <div>
          <div className="text-lg font-semibold text-text">Settings</div>
          <div className="mt-1 text-sm text-muted">
            Manage your profile, notifications, integrations, and appearance.
          </div>
        </div>
      </Reveal>

      <Reveal>
        <PillTabs tabs={tabs} activeId={activeTab} onChange={setActiveTab} />
      </Reveal>

      {activeTab === 'profile' && (
        <Reveal>
          <ProfileSection
            user={user}
            token={token}
            uiLoading={uiLoading}
            onUserUpdated={onUserUpdated}
            onToast={pushToast}
            theme={theme}
            resolvedTheme={resolvedTheme}
            setTheme={setTheme}
          />
        </Reveal>
      )}

      {activeTab === 'appearance' && (
        <Reveal>
          <Card className="p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-text">Appearance</div>
                <div className="mt-1 text-sm text-muted">Choose your theme preference.</div>
              </div>
              <div className="hidden h-10 w-10 rounded-xl bg-gradient-to-r from-primary to-primary2 md:block" aria-hidden="true" />
            </div>
            <div className="mt-5">
              <ThemeSelector value={theme} onChange={setTheme} />
            </div>
          </Card>
        </Reveal>
      )}

      {activeTab === 'notifications' && (
        <Reveal>
          <NotificationsTab pushToast={pushToast} />
        </Reveal>
      )}

      {activeTab === 'security' && (
        <Reveal>
          <SecurityTab user={user} pushToast={pushToast} />
        </Reveal>
      )}

      {activeTab === 'integrations' && (
        <Reveal>
          <IntegrationsTab pushToast={pushToast} />
        </Reveal>
      )}

      {activeTab === 'privacy' && (
        <Reveal>
          <DataPrivacyTab pushToast={pushToast} />
        </Reveal>
      )}
    </div>
  );
}
