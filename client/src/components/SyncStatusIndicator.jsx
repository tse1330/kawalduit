import React, { useEffect, useRef, useState } from 'react';

export default function SyncStatusIndicator({
  isOffline,
  isSyncing,
  pendingCount,
  syncingCount,
  onSync,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const indicatorRef = useRef(null);
  const statusText = isOffline
    ? pendingCount
      ? `Offline • ${pendingCount} transaksi menunggu sync`
      : 'Offline • Disimpan lokal'
    : isSyncing
      ? `Menyinkronkan ${syncingCount || pendingCount} transaksi...`
      : pendingCount
        ? `Online • ${pendingCount} transaksi menunggu sync`
        : 'Online • Tersinkron';
  const signalState = isOffline
    ? 'offline'
    : isSyncing
      ? 'syncing'
      : pendingCount
        ? 'pending'
        : 'online';

  useEffect(() => {
    if (!isOpen) return undefined;
    function closeOnOutsideClick(event) {
      if (indicatorRef.current && !indicatorRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    function closeOnEscape(event) {
      if (event.key === 'Escape') setIsOpen(false);
    }
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('touchstart', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('touchstart', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  return (
    <div
      ref={indicatorRef}
      className={`kd-sync-indicator kd-sync-indicator--${signalState} relative`}
      data-open={isOpen}
    >
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={`Status koneksi: ${statusText}`}
        aria-controls="sync-status-popover"
        aria-expanded={isOpen}
        className="kd-sync-button pixel-btn-sm kd-surface-alt relative flex h-10 w-10 items-center justify-center"
      >
        <svg
          viewBox="0 0 24 24"
          className={`h-5 w-5 ${isSyncing ? 'animate-pulse motion-reduce:animate-none' : ''}`}
          fill="currentColor"
          aria-hidden="true"
        >
          <rect x="2" y="16" width="3.5" height="6" rx=".5" />
          <rect x="7.5" y="12" width="3.5" height="10" rx=".5" />
          <rect x="13" y="8" width="3.5" height="14" rx=".5" />
          <rect x="18.5" y="4" width="3.5" height="18" rx=".5" />
          {isOffline && (
            <path
              d="M4 20 20 4"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="2.5"
            />
          )}
        </svg>
        {pendingCount > 0 && (
          <span className="kd-sync-count" aria-hidden="true">
            {pendingCount > 99 ? '99+' : pendingCount}
          </span>
        )}
      </button>

      <div
        id="sync-status-popover"
        className="kd-sync-popover pixel-card kd-surface absolute left-0 top-full z-50 mt-2 w-max max-w-[calc(100vw-2rem)] p-3 font-mono text-xs"
      >
        <p aria-live="polite" aria-atomic="true">{statusText}</p>
        {!isOffline && pendingCount > 0 && (
          <button
            type="button"
            onClick={() => {
              onSync();
            }}
            disabled={isSyncing}
            className="pixel-btn-sm kd-accent-btn mt-2 px-2.5 py-1.5 font-bold disabled:opacity-60"
          >
            {isSyncing ? 'Menyinkronkan...' : 'Sync sekarang'}
          </button>
        )}
      </div>
    </div>
  );
}
