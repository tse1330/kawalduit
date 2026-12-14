import React, { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { verifyPin } from '../lib/api';

export default function PinLockScreen({ onUnlock }) {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handlePinChange(e) {
    const digitsOnly = e.target.value.replace(/\D/g, '');
    setPin(digitsOnly);
    if (error) setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!pin) {
      setError('Masukkan PIN terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await verifyPin(pin);
      onUnlock();
    } catch (err) {
      setError(err.message || 'PIN tidak valid.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4">
      <div className="crt-scanlines pointer-events-none fixed inset-0 z-40" aria-hidden="true" />
      <div className="gore-vignette pointer-events-none fixed inset-0 z-40" aria-hidden="true" />

      <div className="pixel-card kd-surface relative z-10 w-full max-w-sm p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="pixel-badge kd-accent-btn flex h-14 w-14 items-center justify-center">
            <Lock className="h-6 w-6 stroke-[2.5]" />
          </div>

          <h1 className="kd-heading-accent mt-5 font-pixel text-base tracking-tight">
            KAWALDUIT
          </h1>
          <p className="mt-2 font-mono text-xs font-bold opacity-75">
            Masukkan PIN angka untuk membuka dashboard
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4 font-mono">
          <div>
            <label
              htmlFor="app-pin-input"
              className="mb-1.5 block text-xs font-bold uppercase opacity-80"
            >
              PIN Akses
            </label>
            <div className="relative flex items-center">
              <input
                id="app-pin-input"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="current-password"
                autoFocus
                value={pin}
                onChange={handlePinChange}
                placeholder="••••••"
                aria-label="PIN Akses"
                className="pixel-input kd-surface-alt w-full px-11 py-3 text-center text-lg font-bold tracking-[0.35em] tabular-nums placeholder:tracking-[0.35em] placeholder:opacity-45 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPin((prev) => !prev)}
                aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                className="absolute right-3 z-10 p-1.5 opacity-65 transition hover:opacity-100"
              >
                {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="border-2 border-black/50 bg-rose-600 px-3 py-2 text-center text-xs font-bold text-white"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !pin}
            className="pixel-btn kd-accent-btn flex w-full items-center justify-center gap-2 py-3 font-pixel text-xs uppercase disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShieldCheck className="h-4 w-4 stroke-[2.5]" />
            <span>{submitting ? 'Memverifikasi...' : 'Buka Dashboard'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
