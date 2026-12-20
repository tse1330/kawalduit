import React, { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function BudgetAlertToast({ alerts, onDismiss }) {
  useEffect(() => {
    if (alerts.length === 0) return undefined;
    const timer = window.setTimeout(onDismiss, 9000);
    return () => window.clearTimeout(timer);
  }, [alerts, onDismiss]);

  if (alerts.length === 0) return null;

  return (
    <div className="fixed inset-x-3 top-3 z-[60] mx-auto max-h-[75vh] max-w-xl overflow-y-auto">
      <div
        role="alert"
        aria-live="assertive"
        className="kd-budget-alert pixel-card flex items-start gap-3 p-4 sm:p-5"
      >
        <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-rose-300" />
        <div className="min-w-0 flex-1">
          <h2 className="font-pixel text-xs uppercase sm:text-sm">Batas budget tercapai</h2>
          <ul className="mt-2 space-y-1 font-mono text-sm font-bold">
            {alerts.map((alert) => (
              <li key={alert.stateKey} className="break-words">
                {alert.category}: {alert.percent}%
              </li>
            ))}
          </ul>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup notifikasi budget"
          className="pixel-btn-sm kd-surface-alt shrink-0 p-1.5"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
