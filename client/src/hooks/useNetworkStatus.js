import { useEffect, useState } from 'react';

function getConnection() {
  if (typeof navigator === 'undefined') return null;
  return navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
}

function readNetworkSnapshot() {
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  const conn = getConnection();
  const effectiveType = typeof conn?.effectiveType === 'string' ? conn.effectiveType.toLowerCase() : '';
  const downlink = typeof conn?.downlink === 'number' && Number.isFinite(conn.downlink) ? conn.downlink : null;
  const rtt = typeof conn?.rtt === 'number' && Number.isFinite(conn.rtt) ? conn.rtt : null;
  return { isOnline, effectiveType, downlink, rtt };
}

function classifyNetwork({ isOnline, effectiveType, downlink, rtt }) {
  if (!isOnline) {
    return {
      isOnline: false,
      tier: 'offline',
      bars: 1,
      color: '#EF4444',
      label: 'Offline',
      effectiveType,
      downlink,
      rtt,
    };
  }

  if (effectiveType === 'slow-2g' || effectiveType === '2g') {
    return {
      isOnline: true,
      tier: 'slow',
      bars: 2,
      color: '#F59E0B',
      label: effectiveType.toUpperCase(),
      effectiveType,
      downlink,
      rtt,
    };
  }

  if (
    effectiveType === '3g' ||
    (rtt !== null && rtt >= 500) ||
    (downlink !== null && downlink > 0 && downlink < 1)
  ) {
    return {
      isOnline: true,
      tier: 'slow',
      bars: 3,
      color: '#F59E0B',
      label: effectiveType ? effectiveType.toUpperCase() : 'Lambat',
      effectiveType,
      downlink,
      rtt,
    };
  }

  return {
    isOnline: true,
    tier: 'fast',
    bars: 4,
    color: '#10B981',
    label: effectiveType ? effectiveType.toUpperCase() : 'Online',
    effectiveType,
    downlink,
    rtt,
  };
}

export default function useNetworkStatus() {
  const [snapshot, setSnapshot] = useState(readNetworkSnapshot);

  useEffect(() => {
    const update = () => setSnapshot(readNetworkSnapshot());
    const conn = getConnection();

    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    conn?.addEventListener?.('change', update);

    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
      conn?.removeEventListener?.('change', update);
    };
  }, []);

  return classifyNetwork(snapshot);
}
