import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react';

const iconByVariant = {
  success: CheckCircle2,
  warning: AlertTriangle,
  info: Info,
};

export default function ToastHost({ toasts, onDismiss }) {
  return (
    <div
      className="fixed top-4 right-4 z-50 flex w-[min(420px,calc(100vw-2rem))] flex-col gap-2"
      role="region"
      aria-label="Notifications"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon = iconByVariant[toast.variant || 'info'] || Info;
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 24, y: -6 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={{ opacity: 0, x: 24, y: -6 }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="glass-card border border-border/50 bg-surface/10 px-3 py-3 text-text shadow-xl backdrop-blur-xl"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg bg-surface/10 p-2 text-primary2">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold">{toast.title}</div>
                  {toast.message && (
                    <div className="mt-0.5 text-sm text-muted">{toast.message}</div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDismiss(toast.id)}
                  className="rounded-md px-2 py-1 text-sm text-muted transition-all duration-300 ease-in-out hover:bg-surface/10 hover:text-text focus-visible:outline-none"
                  aria-label="Dismiss notification"
                >
                  ✕
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
