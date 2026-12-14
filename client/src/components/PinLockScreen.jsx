import React, { useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RotateCcw,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { registerAccount, resetUserPin, verifyCredentials } from '../lib/api';
import { USERNAME_REGEX, validatePinStrength } from '../../../shared/pinValidation';

export default function PinLockScreen({ onUnlock }) {
  const [tab, setTab] = useState('login'); // 'login' | 'register' | 'reset'
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function switchTab(nextTab, { keepUsername = false, nextSuccess = '' } = {}) {
    setTab(nextTab);
    setError('');
    setSuccessMsg(nextSuccess);
    setPin('');
    setInviteCode('');
    if (!keepUsername) {
      // Keep typed username when going to reset for convenience
    }
  }

  function handleUsernameChange(e) {
    const cleaned = e.target.value.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 20);
    setUsername(cleaned);
    if (error) setError('');
    if (successMsg) setSuccessMsg('');
  }

  function handlePinChange(e) {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 8);
    setPin(digitsOnly);
    if (error) setError('');
    if (successMsg) setSuccessMsg('');
  }

  function handleInviteCodeChange(e) {
    setInviteCode(e.target.value);
    if (error) setError('');
    if (successMsg) setSuccessMsg('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanUser = username.trim();

    if (!cleanUser) {
      setError('Masukkan username terlebih dahulu.');
      return;
    }

    if (tab === 'register' || tab === 'reset') {
      if (!USERNAME_REGEX.test(cleanUser)) {
        setError('Username harus 3-20 karakter (huruf, angka, underscore).');
        return;
      }
      if (!inviteCode.trim()) {
        setError(
          tab === 'reset'
            ? 'Kode undangan / master kode wajib diisi.'
            : 'Kode undangan wajib diisi.'
        );
        return;
      }
      const pinCheck = validatePinStrength(pin);
      if (!pinCheck.valid) {
        setError(pinCheck.error);
        return;
      }
    } else if (!pin) {
      setError('Masukkan PIN terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccessMsg('');

    try {
      if (tab === 'reset') {
        await resetUserPin({
          username: cleanUser,
          inviteCode: inviteCode.trim(),
          newPin: pin,
        });
        setUsername(cleanUser);
        switchTab('login', {
          keepUsername: true,
          nextSuccess: 'PIN berhasil direset! Silakan masuk dengan PIN baru.',
        });
        return;
      }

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
      const fallbackMsg =
        tab === 'login'
          ? 'Username atau PIN tidak valid.'
          : tab === 'register'
            ? 'Gagal mendaftarkan akun.'
            : 'Gagal mereset PIN.';
      setError(err.message || fallbackMsg);
    } finally {
      setSubmitting(false);
    }
  }

  const isResetMode = tab === 'reset';

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-8">
      <div className="crt-scanlines pointer-events-none fixed inset-0 z-40" aria-hidden="true" />
      <div className="gore-vignette pointer-events-none fixed inset-0 z-40" aria-hidden="true" />

      <div className="pixel-card kd-surface relative z-10 w-full max-w-sm p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="pixel-badge kd-accent-btn flex h-14 w-14 items-center justify-center">
            {tab === 'login' ? (
              <Lock className="h-6 w-6 stroke-[2.5]" />
            ) : tab === 'register' ? (
              <UserPlus className="h-6 w-6 stroke-[2.5]" />
            ) : (
              <RotateCcw className="h-6 w-6 stroke-[2.5]" />
            )}
          </div>

          <h1 className="kd-heading-accent mt-5 font-pixel text-base tracking-tight">
            KAWALDUIT
          </h1>
          <p className="mt-2 font-mono text-xs font-bold opacity-75">
            {tab === 'login'
              ? 'Masuk dengan username & PIN pribadi'
              : tab === 'register'
                ? 'Buat akun keluarga baru terisolasi'
                : 'Reset PIN akun dengan kode otorisasi'}
          </p>
        </div>

        {/* Tab Switcher (hidden in reset mode) */}
        {!isResetMode && (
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
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4 font-mono">
          {successMsg && (
            <div
              role="status"
              className="border-2 border-black/50 bg-emerald-600 px-3 py-2 text-center text-xs font-bold text-white"
            >
              {successMsg}
            </div>
          )}

          <div>
            <label
              htmlFor="app-username-input"
              className="mb-1.5 block text-xs font-bold uppercase opacity-80"
            >
              {tab === 'register' ? 'Username Baru' : 'Username'}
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
                placeholder={tab === 'register' ? 'huruf/angka/_' : 'Username'}
                aria-label={tab === 'register' ? 'Username Baru' : 'Username'}
                className="pixel-input kd-surface-alt w-full py-2.5 pl-9 pr-3 text-sm font-bold placeholder:opacity-45 focus:outline-none"
              />
            </div>
          </div>

          {(tab === 'register' || isResetMode) && (
            <div>
              <label
                htmlFor="app-invite-input"
                className="mb-1.5 block text-xs font-bold uppercase opacity-80"
              >
                {isResetMode ? 'Kode Undangan / Master Kode' : 'Kode Undangan'}
              </label>
              <div className="relative flex items-center">
                <KeyRound className="pointer-events-none absolute left-3 h-4 w-4 opacity-55" />
                <input
                  id="app-invite-input"
                  type="password"
                  autoComplete="off"
                  value={inviteCode}
                  onChange={handleInviteCodeChange}
                  placeholder={
                    isResetMode ? 'Masukkan kode otorisasi' : 'Masukkan kode undangan'
                  }
                  aria-label={isResetMode ? 'Kode Undangan / Master Kode' : 'Kode Undangan'}
                  className="pixel-input kd-surface-alt w-full py-2.5 pl-9 pr-3 text-sm font-bold placeholder:opacity-45 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="app-pin-input"
              className="mb-1.5 block text-xs font-bold uppercase opacity-80"
            >
              {tab === 'login'
                ? 'PIN Akses'
                : tab === 'register'
                  ? 'Buat PIN (4-8 digit)'
                  : 'PIN Baru (4-8 digit)'}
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
                aria-label={
                  tab === 'login' ? 'PIN Akses' : tab === 'register' ? 'Buat PIN' : 'PIN Baru'
                }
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
            disabled={
              submitting || !username || !pin || ((tab === 'register' || isResetMode) && !inviteCode)
            }
            className="pixel-btn kd-accent-btn flex w-full items-center justify-center gap-2 py-3 font-pixel text-xs uppercase disabled:cursor-not-allowed disabled:opacity-50"
          >
            {tab === 'login' ? (
              <ShieldCheck className="h-4 w-4 stroke-[2.5]" />
            ) : tab === 'register' ? (
              <UserPlus className="h-4 w-4 stroke-[2.5]" />
            ) : (
              <RotateCcw className="h-4 w-4 stroke-[2.5]" />
            )}
            <span>
              {submitting
                ? tab === 'login'
                  ? 'Memverifikasi...'
                  : tab === 'register'
                    ? 'Mendaftarkan...'
                    : 'Mereset...'
                : tab === 'login'
                  ? 'Buka Dashboard'
                  : tab === 'register'
                    ? 'Daftar & Masuk'
                    : 'Reset PIN'}
            </span>
          </button>

          {tab === 'login' && (
            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={() => switchTab('reset', { keepUsername: true })}
                className="font-mono text-xs font-bold underline decoration-dotted underline-offset-4 opacity-75 transition hover:opacity-100"
              >
                Lupa PIN?
              </button>
            </div>
          )}

          {isResetMode && (
            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={() => switchTab('login', { keepUsername: true })}
                className="inline-flex items-center gap-1.5 font-mono text-xs font-bold opacity-80 transition hover:opacity-100"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Kembali ke Login</span>
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
