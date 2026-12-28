import React from 'react';

const CHUNK_RELOAD_KEY = 'kd_chunk_reload_at';
const CHUNK_RELOAD_COOLDOWN_MS = 10_000;
const CHUNK_ERROR_RE =
  /Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk [\d]+ failed/i;

export function isChunkLoadError(error) {
  const message =
    error instanceof Error ? `${error.name}: ${error.message}` : String(error || '');
  return CHUNK_ERROR_RE.test(message);
}

export function tryReloadForChunkError() {
  if (typeof window === 'undefined') return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  try {
    const now = Date.now();
    const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
    if (
      Number.isFinite(lastReload) &&
      lastReload > 0 &&
      now - lastReload < CHUNK_RELOAD_COOLDOWN_MS
    ) {
      return false;
    }
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

export default class ErrorBoundary extends React.Component {
  state = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : 'Kesalahan tidak terduga.',
    };
  }

  componentDidCatch(error, info) {
    console.error('Kesalahan aplikasi tidak terduga.', error, info);
    if (isChunkLoadError(error)) {
      tryReloadForChunkError();
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main
        className="kd-lock-screen flex min-h-dvh items-center justify-center px-4 font-mono"
        style={{ backgroundColor: '#090C0E', color: '#F1F5F9' }}
      >
        <div
          className="pixel-card kd-surface w-full max-w-md p-6 text-center"
          style={{
            backgroundColor: '#12181C',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: '16px',
          }}
        >
          <h1 className="kd-heading-accent font-pixel text-xs">TERJADI KESALAHAN</h1>
          <p className="mt-4 text-sm">
            Aplikasi mengalami kendala saat memuat tampilan. Muat ulang untuk mencoba kembali.
          </p>
          {this.state.errorMessage && (
            <p className="mt-2 break-words text-xs opacity-60">{this.state.errorMessage}</p>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="pixel-btn kd-accent-btn mt-5 px-4 py-2 text-sm font-bold"
            style={{
              backgroundColor: '#10B981',
              color: '#062118',
              borderRadius: '10px',
            }}
          >
            Muat Ulang Aplikasi
          </button>
        </div>
      </main>
    );
  }
}
