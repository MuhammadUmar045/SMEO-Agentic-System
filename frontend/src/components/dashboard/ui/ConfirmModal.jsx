import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';

/**
 * Reusable confirmation dialog.
 *
 * Props:
 *   open        {boolean}   - whether the modal is visible
 *   title       {string}    - dialog heading
 *   message     {string}    - descriptive body text
 *   confirmLabel {string}   - label for the confirm button (default: "Confirm")
 *   cancelLabel  {string}   - label for the cancel button (default: "Cancel")
 *   danger      {boolean}   - style confirm button red
 *   loading     {boolean}   - show spinner on confirm button
 *   onConfirm   {function}  - called when user clicks confirm
 *   onCancel    {function}  - called when user clicks cancel or overlay
 */
export default function ConfirmModal({
  open,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}) {
  /* close on Escape */
  useEffect(() => {
    if (!open) return;
    const handler = (e) => { if (e.key === 'Escape') onCancel?.(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
            onClick={onCancel}
            aria-hidden="true"
          />

          {/* dialog */}
          <motion.div
            key="dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby={message ? 'confirm-desc' : undefined}
            initial={{ opacity: 0, scale: 0.93, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.93, y: 12 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className="fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border/40 bg-bg p-6 shadow-2xl"
          >
            <div className="flex items-start gap-4">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
                  danger ? 'border-danger/30 bg-danger/10 text-danger' : 'border-primary/30 bg-primary/10 text-primary2'
                }`}
                aria-hidden="true"
              >
                <AlertTriangle className="h-5 w-5" />
              </div>

              <div className="flex-1">
                <div className="pr-6 text-base font-semibold text-text" id="confirm-title">
                  {title}
                </div>
                {message && (
                  <div className="mt-1.5 text-sm text-muted" id="confirm-desc">
                    {message}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onCancel}
                className="absolute right-4 top-4 rounded-lg p-1 text-muted transition hover:bg-surface2 hover:text-text"
                aria-label="Close dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="rounded-xl border border-border/40 bg-surface/10 px-4 py-2 text-sm font-medium text-text transition hover:bg-surface/20 disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={loading}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${
                  danger
                    ? 'border-danger/30 bg-danger/15 text-danger hover:bg-danger/25'
                    : 'border-primary/30 bg-primary/15 text-primary2 hover:bg-primary/25'
                }`}
              >
                {loading && (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                )}
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
