import React, { useEffect, useRef, useState } from 'react';

export default function SyncStatusIndicator({
  theme,
  isOffline,
  isSyncing,
  pendingCount,
  syncingCount,
  onSync,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const indicatorRef = useRef(null);
  const displayCount = pendingCount;
  const showSyncing = isSyncing && pendingCount > 0;
  const signalColor = isOffline
    ? theme === 'gore-brutal'
      ? '#ffffff'
      : '#ef4444'
    : theme === 'solarpaper'
      ? '#16a34a'
      : '#22c55e';
  const statusText = isOffline
    ? pendingCount
      ? `Offline • ${pendingCount} menunggu sync`
      : 'Offline • Disimpan lokal'
    : showSyncing
      ? `Menyinkronkan ${syncingCount || pendingCount} transaksi...`
      : pendingCount
        ? `Online • ${pendingCount} transaksi menunggu sync`
        : 'Online • Tersinkron';
  const signalState = isOffline
    ? 'offline'
    : showSyncing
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
        className="kd-sync-button relative flex h-7 w-7 items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
      >
        <svg
          viewBox="0 0 24 24"
          className={`h-5 w-5 ${showSyncing ? 'animate-pulse motion-reduce:animate-none' : ''}`}
          fill="currentColor"
          style={{ color: signalColor }}
          aria-hidden="true"
        >
          <rect x="2" y="16" width="3.5" height="6" rx=".5" />
          <rect x="7.5" y="12" width="3.5" height="10" rx=".5" />
          <rect x="13" y="8" width="3.5" height="14" rx=".5" />
          <rect x="18.5" y="4" width="3.5" height="18" rx=".5" />
          {isOffline && (
            <line
              x1="4"
              y1="20"
              x2="20"
              y2="4"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="2.5"
            />
          )}
        </svg>
        {displayCount > 0 && (
          <span className="kd-sync-count" aria-hidden="true">
            {displayCount > 99 ? '99+' : displayCount}
          </span>
        )}
      </button>

      <div
        id="sync-status-popover"
        className="kd-sync-popover pixel-card kd-surface absolute right-0 top-full z-[60] mt-2 w-max max-w-[calc(100vw-2rem)] p-3 font-mono text-xs"
      >
        <p aria-live="polite" aria-atomic="true">{statusText}</p>
        {!isOffline && displayCount > 0 && (
          <button
            type="button"
            onClick={() => {
              onSync();
            }}
            disabled={showSyncing}
            className="pixel-btn-sm kd-accent-btn mt-2 px-2.5 py-1.5 font-bold disabled:opacity-60"
          >
            {showSyncing ? 'Menyinkronkan...' : 'Sync Sekarang'}
          </button>
        )}
      </div>
    </div>
  );
}
