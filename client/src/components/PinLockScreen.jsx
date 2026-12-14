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
    <div className="flex min-h-screen items-center justify-center bg-[#0F0F11] px-4 text-zinc-100">
      <div className="w-full max-w-sm rounded-3xl border border-zinc-800 bg-[#18181B] p-6 shadow-2xl sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D4AF37]/30 bg-[#D4AF37]/15 text-[#D4AF37] shadow-lg shadow-[#D4AF37]/10">
            <Lock className="h-6 w-6" />
          </div>

          <h1 className="mt-4 text-xl font-bold tracking-tight text-zinc-100">
            Kawal<span className="text-[#D4AF37]">Duit</span>
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Masukkan PIN angka untuk membuka dashboard
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="app-pin-input" className="mb-1.5 block text-xs font-medium text-zinc-400">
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
                className="w-full rounded-xl border border-zinc-800 bg-[#0F0F11] py-3 pl-4 pr-11 text-center text-lg font-bold tracking-[0.35em] tabular-nums text-zinc-100 placeholder:tracking-[0.35em] placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPin((prev) => !prev)}
                aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                className="absolute right-3 rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-200"
              >
                {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-center text-xs text-rose-400"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !pin}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] py-3 text-sm font-bold text-zinc-950 transition hover:bg-[#E5C65C] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{submitting ? 'Memverifikasi...' : 'Buka Dashboard'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
