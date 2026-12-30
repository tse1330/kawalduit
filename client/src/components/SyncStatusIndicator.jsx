import React, { useEffect, useRef, useState } from 'react';
import useNetworkStatus from '../hooks/useNetworkStatus';

const BARS = [
  { x: 2, y: 16, width: 3.5, height: 6 },
  { x: 7.5, y: 12, width: 3.5, height: 10 },
  { x: 13, y: 8, width: 3.5, height: 14 },
  { x: 18.5, y: 4, width: 3.5, height: 18 },
];

export default function SyncStatusIndicator({
  isOffline,
  isSyncing,
  pendingCount,
  syncingCount,
  onSync,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const indicatorRef = useRef(null);
  const network = useNetworkStatus();

  const effectiveOffline = isOffline || !network.isOnline;
  const activeBars = effectiveOffline ? 1 : network.bars;
  const signalColor = effectiveOffline ? '#EF4444' : network.color;
  const isSlow = !effectiveOffline && network.tier === 'slow';
  const showSyncing = isSyncing && pendingCount > 0;
  const displayCount = pendingCount;

  const statusText = effectiveOffline
    ? pendingCount
      ? `Offline • ${pendingCount} menunggu sync`
      : 'Offline • Disimpan lokal'
    : showSyncing
      ? `Menyinkronkan ${syncingCount || pendingCount} transaksi...`
      : pendingCount
        ? `${network.label} • ${pendingCount} transaksi menunggu sync`
        : isSlow
          ? `${network.label} • Koneksi lambat`
          : `${network.label} • Tersinkron`;

  const signalMeta =
    !effectiveOffline && (network.downlink !== null || network.rtt !== null)
      ? [
          network.downlink !== null ? `${network.downlink.toFixed(1)} Mbps` : null,
          network.rtt !== null ? `${Math.round(network.rtt)} ms` : null,
        ]
          .filter(Boolean)
          .join(' • ')
      : '';

  const signalState = effectiveOffline
    ? 'offline'
    : showSyncing
      ? 'syncing'
      : pendingCount
        ? 'pending'
        : isSlow
          ? 'slow'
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
        className="kd-sync-button relative flex h-[clamp(32px,8.5vw,38px)] w-[clamp(32px,8.5vw,38px)] shrink-0 items-center justify-center rounded-full transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
      >
        <svg
          viewBox="0 0 24 24"
          className={`h-[18px] w-[18px] ${showSyncing ? 'animate-pulse motion-reduce:animate-none' : ''}`}
          aria-hidden="true"
        >
          {BARS.map((bar, index) => {
            const isActive = index < activeBars;
            return (
              <rect
                key={bar.x}
                x={bar.x}
                y={bar.y}
                width={bar.width}
                height={bar.height}
                rx="0.75"
                fill={isActive ? signalColor : 'var(--kd-signal-track)'}
                opacity={effectiveOffline && isActive ? 0.65 : 1}
              />
            );
          })}
          {effectiveOffline && (
            <line
              x1="4"
              y1="20"
              x2="20"
              y2="4"
              stroke={signalColor}
              strokeLinecap="round"
              strokeWidth="2.4"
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
        <p aria-live="polite" aria-atomic="true" className="font-semibold">
          {statusText}
        </p>
        {signalMeta && (
          <p className="mt-1 text-[10px] opacity-70">{signalMeta}</p>
        )}
        {!effectiveOffline && displayCount > 0 && (
          <button
            type="button"
            onClick={() => onSync?.()}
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
