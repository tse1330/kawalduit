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
    <div className="flex min-h-screen items-center justify-center px-4 text-[#111827] dark:text-zinc-100">
      <div className="pixel-card w-full max-w-sm bg-white p-6 dark:bg-[#18181B] sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="pixel-badge flex h-14 w-14 items-center justify-center bg-gradient-to-br from-amber-300 to-orange-400 text-[#111827]">
            <Lock className="h-6 w-6 stroke-[2.5]" />
          </div>

          <h1 className="mt-5 font-pixel text-base tracking-tight text-[#111827] dark:text-[#FACC15]">
            KAWAL<span className="text-orange-600 dark:text-amber-200">DUIT</span>
          </h1>
          <p className="mt-2 font-mono text-xs font-bold text-slate-600 dark:text-zinc-400">
            Masukkan PIN angka untuk membuka dashboard
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4 font-mono">
          <div>
            <label
              htmlFor="app-pin-input"
              className="mb-1.5 block text-xs font-bold uppercase text-slate-700 dark:text-zinc-300"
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
                className="pixel-input w-full bg-slate-50 px-11 py-3 text-center text-lg font-bold tracking-[0.35em] tabular-nums text-[#111827] placeholder:tracking-[0.35em] placeholder:text-slate-400 focus:outline-none dark:bg-[#0F0F11] dark:text-zinc-100 dark:placeholder:text-zinc-600"
              />
              <button
                type="button"
                onClick={() => setShowPin((prev) => !prev)}
                aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                className="absolute right-3 z-10 p-1.5 text-slate-500 transition hover:text-[#111827] dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="border-2 border-[#111827] bg-rose-300 px-3 py-2 text-center text-xs font-bold text-[#111827]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !pin}
            className="pixel-btn flex w-full items-center justify-center gap-2 bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 py-3 font-pixel text-xs uppercase text-[#111827] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShieldCheck className="h-4 w-4 stroke-[2.5]" />
            <span>{submitting ? 'Memverifikasi...' : 'Buka Dashboard'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
