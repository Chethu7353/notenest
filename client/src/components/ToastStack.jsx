import { X, Sparkles, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function ToastStack({ toasts, onDismiss }) {
  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack no-print" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'error'
            ? AlertCircle
            : toast.tone === 'sync'
              ? Sparkles
              : CheckCircle2;
        return (
          <div key={toast.id} className={`toast toast-${toast.tone || 'info'}`} role="status">
            <Icon size={16} className="toast-icon" aria-hidden="true" />
            <span className="toast-text">{toast.message}</span>
            <button
              type="button"
              className="toast-close"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
