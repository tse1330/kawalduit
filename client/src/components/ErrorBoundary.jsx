import React from 'react';

export default class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Kesalahan aplikasi tidak terduga.', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="kd-lock-screen flex min-h-dvh items-center justify-center px-4 font-mono">
        <div className="pixel-card kd-surface w-full max-w-md p-6 text-center">
          <h1 className="kd-heading-accent font-pixel text-xs">TERJADI KESALAHAN</h1>
          <p className="mt-4 text-sm">
            Aplikasi mengalami kendala. Muat ulang untuk mencoba kembali.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="pixel-btn kd-accent-btn mt-5 px-4 py-2 text-sm font-bold"
          >
            Muat Ulang Aplikasi
          </button>
        </div>
      </main>
    );
  }
}
