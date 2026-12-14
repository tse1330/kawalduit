import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, User, UserPlus } from 'lucide-react';
import { registerAccount, verifyCredentials } from '../lib/api';

const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;
const PIN_REGEX = /^\d{4,8}$/;

export default function PinLockScreen({ onUnlock }) {
  const [tab, setTab] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function switchTab(nextTab) {
    setTab(nextTab);
    setError('');
    setPin('');
    setInviteCode('');
  }

  function handleUsernameChange(e) {
    const normalized = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
    setUsername(normalized);
    if (error) setError('');
  }

  function handlePinChange(e) {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 8);
    setPin(digitsOnly);
    if (error) setError('');
  }

  function handleInviteCodeChange(e) {
    setInviteCode(e.target.value);
    if (error) setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanUser = username.trim().toLowerCase();

    if (!cleanUser) {
      setError('Masukkan username terlebih dahulu.');
      return;
    }
    if (!pin) {
      setError('Masukkan PIN terlebih dahulu.');
      return;
    }

    if (tab === 'register') {
      if (!USERNAME_REGEX.test(cleanUser)) {
        setError('Username harus 3-20 karakter (huruf kecil, angka, underscore).');
        return;
      }
      if (!PIN_REGEX.test(pin)) {
        setError('PIN harus 4-8 digit angka.');
        return;
      }
      if (!inviteCode.trim()) {
        setError('Kode undangan wajib diisi.');
        return;
      }
    }

    setSubmitting(true);
    setError('');
    try {
      const unlockedUser =
        tab === 'login'
          ? await verifyCredentials(cleanUser, pin)
          : await registerAccount({
              username: cleanUser,
              pin,
              inviteCode: inviteCode.trim(),
            });
      onUnlock(unlockedUser);
    } catch (err) {
      setError(
        err.message ||
          (tab === 'login' ? 'Username atau PIN tidak valid.' : 'Gagal mendaftarkan akun.')
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-8">
      <div className="crt-scanlines pointer-events-none fixed inset-0 z-40" aria-hidden="true" />
      <div className="gore-vignette pointer-events-none fixed inset-0 z-40" aria-hidden="true" />

      <div className="pixel-card kd-surface relative z-10 w-full max-w-sm p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="pixel-badge kd-accent-btn flex h-14 w-14 items-center justify-center">
            {tab === 'login' ? (
              <Lock className="h-6 w-6 stroke-[2.5]" />
            ) : (
              <UserPlus className="h-6 w-6 stroke-[2.5]" />
            )}
          </div>

          <h1 className="kd-heading-accent mt-5 font-pixel text-base tracking-tight">
            KAWALDUIT
          </h1>
          <p className="mt-2 font-mono text-xs font-bold opacity-75">
            {tab === 'login'
              ? 'Masuk dengan username & PIN pribadi'
              : 'Buat akun keluarga baru terisolasi'}
          </p>
        </div>

        {/* Tab Switcher */}
        <div
          role="tablist"
          aria-label="Mode autentikasi"
          className="mt-5 grid grid-cols-2 gap-1.5 font-mono text-xs font-bold"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            onClick={() => switchTab('login')}
            className={`pixel-btn-sm py-2 transition ${
              tab === 'login' ? 'kd-accent-btn' : 'kd-surface-alt opacity-75 hover:opacity-100'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'register'}
            onClick={() => switchTab('register')}
            className={`pixel-btn-sm py-2 transition ${
              tab === 'register' ? 'kd-accent-btn' : 'kd-surface-alt opacity-75 hover:opacity-100'
            }`}
          >
            Akun Baru
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4 font-mono">
          <div>
            <label
              htmlFor="app-username-input"
              className="mb-1.5 block text-xs font-bold uppercase opacity-80"
            >
              {tab === 'login' ? 'Username' : 'Username Baru'}
            </label>
            <div className="relative flex items-center">
              <User className="pointer-events-none absolute left-3 h-4 w-4 opacity-55" />
              <input
                id="app-username-input"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoFocus
                value={username}
                onChange={handleUsernameChange}
                placeholder={tab === 'login' ? 'niko' : 'huruf kecil/angka/_'}
                aria-label={tab === 'login' ? 'Username' : 'Username Baru'}
                className="pixel-input kd-surface-alt w-full py-2.5 pl-9 pr-3 text-sm font-bold placeholder:opacity-45 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="app-pin-input"
              className="mb-1.5 block text-xs font-bold uppercase opacity-80"
            >
              {tab === 'login' ? 'PIN Akses' : 'Buat PIN (4-8 digit)'}
            </label>
            <div className="relative flex items-center">
              <input
                id="app-pin-input"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                value={pin}
                onChange={handlePinChange}
                placeholder="••••••"
                aria-label={tab === 'login' ? 'PIN Akses' : 'Buat PIN'}
                className="pixel-input kd-surface-alt w-full px-11 py-2.5 text-center text-lg font-bold tracking-[0.35em] tabular-nums placeholder:tracking-[0.35em] placeholder:opacity-45 focus:outline-none"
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

          {tab === 'register' && (
            <div>
              <label
                htmlFor="app-invite-input"
                className="mb-1.5 block text-xs font-bold uppercase opacity-80"
              >
                Kode Undangan
              </label>
              <div className="relative flex items-center">
                <KeyRound className="pointer-events-none absolute left-3 h-4 w-4 opacity-55" />
                <input
                  id="app-invite-input"
                  type="password"
                  autoComplete="off"
                  value={inviteCode}
                  onChange={handleInviteCodeChange}
                  placeholder="Masukkan kode undangan"
                  aria-label="Kode Undangan"
                  className="pixel-input kd-surface-alt w-full py-2.5 pl-9 pr-3 text-sm font-bold placeholder:opacity-45 focus:outline-none"
                />
              </div>
            </div>
          )}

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
            disabled={submitting || !username || !pin || (tab === 'register' && !inviteCode)}
            className="pixel-btn kd-accent-btn flex w-full items-center justify-center gap-2 py-3 font-pixel text-xs uppercase disabled:cursor-not-allowed disabled:opacity-50"
          >
            {tab === 'login' ? (
              <ShieldCheck className="h-4 w-4 stroke-[2.5]" />
            ) : (
              <UserPlus className="h-4 w-4 stroke-[2.5]" />
            )}
            <span>
              {submitting
                ? tab === 'login'
                  ? 'Memverifikasi...'
                  : 'Mendaftarkan...'
                : tab === 'login'
                  ? 'Buka Dashboard'
                  : 'Daftar & Masuk'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
