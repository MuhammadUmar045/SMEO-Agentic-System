import React, { useEffect, useMemo, useState } from 'react';
import { Camera, Save } from 'lucide-react';
import { Moon, Sun } from 'lucide-react';
import Reveal from '../ui/Reveal';
import RippleButton from '../ui/RippleButton';
import Skeleton from '../ui/Skeleton';
import { apiFetch } from '../../../lib/api';

export default function ProfileSection({
  user,
  token,
  uiLoading,
  onUserUpdated,
  onToast,
  theme,
  resolvedTheme,
  setTheme,
}) {
  const [saving, setSaving] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [pwError, setPwError] = useState('');

  const initial = useMemo(
    () => ({ name: user?.name || '', email: user?.email || '' }),
    [user?.email, user?.name]
  );

  const [draftName, setDraftName] = useState(initial.name);
  const [draftEmail, setDraftEmail] = useState(initial.email);
  const [draftRole, setDraftRole] = useState('Executive');
  const [draftTimezone, setDraftTimezone] = useState('Eastern Time (ET)');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    setDraftName(initial.name);
    setDraftEmail(initial.email);
  }, [initial.email, initial.name]);

  const save = async () => {
    setFormError('');
    if (!token) {
      setFormError('Please sign in again.');
      return;
    }

    const nextName = (draftName || '').trim();
    const nextEmail = (draftEmail || '').trim();
    if (!nextName) {
      setFormError('Name cannot be empty.');
      return;
    }
    if (!nextEmail) {
      setFormError('Email cannot be empty.');
      return;
    }

    setSaving(true);
    try {
      const data = await apiFetch('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ name: nextName, email: nextEmail }),
      });
      onUserUpdated?.(data.user);
      onToast?.({ variant: 'success', title: 'Profile updated', message: 'Your changes are saved.' });
    } catch (e) {
      setFormError(e.message);
      onToast?.({ variant: 'warning', title: 'Update failed', message: e.message });
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async () => {
    setPwError('');
    if (!token) {
      setPwError('Please sign in again.');
      return;
    }

    if (!newPassword || newPassword.length < 8) {
      setPwError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Passwords do not match.');
      return;
    }

    setPwSaving(true);
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ current_password: currentPassword || null, new_password: newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onToast?.({ variant: 'success', title: 'Password updated', message: 'Your password has been changed.' });
    } catch (e) {
      setPwError(e.message);
      onToast?.({ variant: 'warning', title: 'Password update failed', message: e.message });
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Reveal>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="text-lg font-semibold text-text">Profile Information</div>
            <div className="mt-1 text-sm text-muted">Update your personal information and preferences.</div>
          </div>

          <RippleButton
            type="button"
            onClick={() => setTheme?.((resolvedTheme || theme) === 'dark' ? 'light' : 'dark')}
            className="w-full rounded-xl border border-border bg-bg/40 px-4 py-2.5 text-sm font-semibold text-text transition-all duration-300 hover:bg-surface2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:w-auto"
            aria-label="Toggle dark mode"
          >
            <span className="inline-flex items-center justify-center gap-2">
              {(resolvedTheme || theme) === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span>{(resolvedTheme || theme) === 'dark' ? 'Switch to Light' : 'Switch to Dark'}</span>
            </span>
          </RippleButton>
        </div>
      </Reveal>

      <Reveal>
        {uiLoading ? (
          <Skeleton className="h-[220px]" />
        ) : (
          <div className="rounded-2xl border border-border bg-surface p-6">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-5">
                <div className="relative h-20 w-20">
                  <div className="grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-primary to-primary2 text-2xl font-semibold text-white">
                    {(user?.name || user?.email || '?').slice(0, 1).toUpperCase()}
                  </div>
                  <button
                    type="button"
                    onClick={() => onToast?.({ variant: 'info', title: 'Coming soon', message: 'Avatar uploads are not connected yet.' })}
                    className="absolute -bottom-2 -right-2 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-bg/40 text-text transition-all duration-300 hover:bg-surface2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    aria-label="Change avatar"
                    title="Change avatar"
                  >
                    <Camera className="h-4 w-4" />
                  </button>
                </div>

                <div>
                  <div className="text-base font-semibold text-text">{user?.name || 'User'}</div>
                  <div className="mt-1 text-sm text-muted">{user?.email || '—'}</div>
                </div>
              </div>

              <div className="sm:text-right">
                <button
                  type="button"
                  onClick={() => onToast?.({ variant: 'info', title: 'Coming soon', message: 'Avatar uploads are not connected yet.' })}
                  className="inline-flex items-center justify-center rounded-xl border border-border bg-bg/40 px-4 py-2.5 text-sm font-semibold text-text transition-all duration-300 hover:bg-surface2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  Change Avatar
                </button>
                <div className="mt-2 text-xs text-muted">JPG, PNG or GIF. Max size 2MB.</div>
              </div>
            </div>

            <div className="mt-6 border-t border-border" />

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <label className="block">
                <div className="text-sm font-semibold text-text">Full Name</div>
                <input
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm text-text placeholder:text-muted transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                />
              </label>

              <label className="block">
                <div className="text-sm font-semibold text-text">Email</div>
                <input
                  value={draftEmail}
                  onChange={(e) => setDraftEmail(e.target.value)}
                  disabled={Boolean(user?.auth_provider && user.auth_provider !== 'local')}
                  className={
                    "mt-2 w-full rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm text-text placeholder:text-muted transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 " +
                    (user?.auth_provider && user.auth_provider !== 'local' ? 'cursor-not-allowed opacity-60' : '')
                  }
                />
                {user?.auth_provider && user.auth_provider !== 'local' ? (
                  <div className="mt-2 text-xs text-muted">Email is managed by {user.auth_provider}.</div>
                ) : null}
              </label>

              <label className="block">
                <div className="text-sm font-semibold text-text">Role</div>
                <input
                  value={draftRole}
                  onChange={(e) => setDraftRole(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm text-text placeholder:text-muted transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  placeholder="Executive"
                />
              </label>

              <label className="block">
                <div className="text-sm font-semibold text-text">Timezone</div>
                <select
                  value={draftTimezone}
                  onChange={(e) => setDraftTimezone(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm text-text transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <option>Eastern Time (ET)</option>
                  <option>Central Time (CT)</option>
                  <option>Mountain Time (MT)</option>
                  <option>Pacific Time (PT)</option>
                  <option>UTC</option>
                </select>
              </label>
            </div>

            {formError ? (
              <div className="mt-5 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-text">
                {formError}
              </div>
            ) : null}

            <div className="mt-6 flex items-center justify-end">
              <RippleButton
                type="button"
                onClick={save}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary2 px-5 py-2.5 text-sm font-semibold text-white transition-all duration-300 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                {saving ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    Saving…
                  </span>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Save Changes
                  </>
                )}
              </RippleButton>
            </div>
          </div>
        )}
      </Reveal>

      <Reveal>
        {uiLoading ? (
          <Skeleton className="h-[260px]" />
        ) : (
          <div className="rounded-2xl border border-border bg-surface p-6">
            <div className="flex flex-col gap-1">
              <div className="text-sm font-semibold text-text">Reset Password</div>
              <div className="text-sm text-muted">Update your password securely.</div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <div className="text-xs font-semibold text-muted">Current password</div>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder={user?.auth_provider && user.auth_provider !== 'local' ? 'Optional (OAuth account)' : ''}
                  className="mt-2 w-full rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm text-text outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-primary/40"
                />
              </label>

              <div className="hidden sm:block" />

              <label className="block">
                <div className="text-xs font-semibold text-muted">New password</div>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm text-text outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-primary/40"
                />
                <div className="mt-2 text-xs text-muted">Use at least 8 characters.</div>
              </label>

              <label className="block">
                <div className="text-xs font-semibold text-muted">Confirm new password</div>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-border bg-bg/40 px-4 py-3 text-sm text-text outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-primary/40"
                />
              </label>
            </div>

            {pwError ? (
              <div className="mt-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-text">
                {pwError}
              </div>
            ) : null}

            <div className="mt-4 flex items-center justify-end">
              <RippleButton
                type="button"
                onClick={savePassword}
                disabled={pwSaving}
                className="rounded-xl border border-border bg-bg/40 px-4 py-2.5 text-sm font-semibold text-text transition-all duration-300 hover:bg-surface2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                {pwSaving ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-border/50 border-t-primary2" />
                    Updating…
                  </span>
                ) : (
                  'Update password'
                )}
              </RippleButton>
            </div>
          </div>
        )}
      </Reveal>
    </div>
  );
}
