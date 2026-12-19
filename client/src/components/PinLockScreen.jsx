import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import {
  fetchAuthConfig,
  loginWithPasskey,
  registerAccount,
  resetUserPin,
  verifyCredentials,
} from '../lib/api';
import { USERNAME_REGEX, validatePinStrength } from '../../../shared/pinValidation';

export default function PinLockScreen({ onUnlock }) {
  const [tab, setTab] = useState('login'); // 'login' | 'register' | 'reset'
  const [registrationMode, setRegistrationMode] = useState('invite');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [newRecoveryCode, setNewRecoveryCode] = useState('');
  const [pendingRecovery, setPendingRecovery] = useState(null); // { username, recoveryCode }
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetchAuthConfig()
      .then((res) => {
        if (active && res?.registrationMode) {
          setRegistrationMode(res.registrationMode);
        }
      })
      .catch(() => {
        // Default to 'invite' if config fetch fails
      });
    return () => {
      active = false;
    };
  }, []);

  function switchTab(nextTab, { nextSuccess = '', nextRecoveryCode = '' } = {}) {
    setTab(nextTab);
    setError('');
    setSuccessMsg(nextSuccess);
    setNewRecoveryCode(nextRecoveryCode);
    setPin('');
    setInviteCode('');
    setCopied(false);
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

  async function handleCopyCode(code) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  }

  const handlePasskeyLogin = useCallback(async () => {
    if (
      typeof window === 'undefined' ||
      typeof navigator === 'undefined' ||
      !window.PublicKeyCredential ||
      typeof navigator.credentials?.get !== 'function'
    ) {
      setError('Perangkat/browser ini tidak mendukung Passkey.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccessMsg('');
    try {
      const unlockedUser = await loginWithPasskey(username.trim());
      onUnlock(unlockedUser);
    } catch (err) {
      setError(err.message || 'Gagal membuka dengan Sidik Jari.');
    } finally {
      setSubmitting(false);
    }
  }, [username, onUnlock]);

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
      if (tab === 'register' && registrationMode !== 'public' && !inviteCode.trim()) {
        setError('Kode undangan wajib diisi.');
        return;
      }
      if (tab === 'reset' && !inviteCode.trim()) {
        setError('Recovery Code wajib diisi.');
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
    setNewRecoveryCode('');

    try {
      if (tab === 'reset') {
        const res = await resetUserPin({
          username: cleanUser,
          recoveryCode: inviteCode.trim(),
          newPin: pin,
        });
        setUsername(cleanUser);
        switchTab('login', {
          nextSuccess: 'PIN berhasil direset! Simpan Recovery Code baru Anda:',
          nextRecoveryCode: res?.newRecoveryCode || '',
        });
        return;
      }

      if (tab === 'register') {
        const res = await registerAccount({
          username: cleanUser,
          pin,
          inviteCode: registrationMode === 'public' ? '' : inviteCode.trim(),
        });
        setPendingRecovery({
          username: res.username,
          recoveryCode: res.recoveryCode,
        });
        return;
      }

      const unlockedUser = await verifyCredentials(cleanUser, pin);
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
  const showInviteInput =
    isResetMode || (tab === 'register' && registrationMode !== 'public');

  if (pendingRecovery) {
    return (
      <div className="relative flex min-h-screen items-center justify-center px-4 py-8">
        <div className="crt-scanlines pointer-events-none fixed inset-0 z-40" aria-hidden="true" />
        <div className="gore-vignette pointer-events-none fixed inset-0 z-40" aria-hidden="true" />

        <div className="pixel-card kd-surface relative z-10 w-full max-w-sm p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="pixel-badge kd-accent-btn flex h-14 w-14 items-center justify-center">
              <ShieldAlert className="h-6 w-6 stroke-[2.5]" />
            </div>
            <h1 className="kd-heading-accent mt-5 font-pixel text-sm tracking-tight">
              SIMPAN RECOVERY CODE ANDA
            </h1>
            <p className="mt-2 font-mono text-xs font-bold opacity-80">
              Kode ini hanya ditampilkan sekali untuk akun{' '}
              <span className="underline">@{pendingRecovery.username}</span>. Gunakan jika suatu
              saat lupa PIN.
            </p>
          </div>

          <div className="pixel-input kd-surface-alt mt-5 p-4 text-center">
            <div className="select-all font-mono text-lg font-bold tracking-[0.18em]">
              {pendingRecovery.recoveryCode}
            </div>
          </div>

          <div className="mt-4 space-y-2.5 font-mono">
            <button
              type="button"
              onClick={() => handleCopyCode(pendingRecovery.recoveryCode)}
              className="pixel-btn-sm kd-surface-alt flex w-full items-center justify-center gap-2 py-2.5 text-xs font-bold"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-500" />
                  <span>Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Salin Kode</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onUnlock(pendingRecovery.username)}
              className="pixel-btn kd-accent-btn flex w-full items-center justify-center gap-2 py-3 font-pixel text-xs uppercase"
            >
              <ShieldCheck className="h-4 w-4 stroke-[2.5]" />
              <span>Saya Sudah Simpan, Lanjut ke Dashboard</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:20px_20px] px-4 py-8">
      <div className="crt-scanlines pointer-events-none fixed inset-0 z-40" aria-hidden="true" />
      <div className="gore-vignette pointer-events-none fixed inset-0 z-40" aria-hidden="true" />

      <div
        className="pixel-card kd-surface relative z-10 w-full max-w-sm overflow-hidden p-0"
        style={{ boxShadow: '6px 6px 0 var(--kd-accent)' }}
      >
        {/* Terminal Top Bar */}
        <div className="kd-surface-alt flex items-center gap-2 border-b-2 border-black/40 px-3.5 py-2 font-mono text-[10px] font-bold">
          <div className="flex items-center gap-1" aria-hidden="true">
            <span className="inline-block h-2 w-2 bg-rose-500" />
            <span className="inline-block h-2 w-2 bg-amber-400" />
            <span className="inline-block h-2 w-2 bg-emerald-400" />
          </div>
          <span className="tracking-wider opacity-85">AUTH GATE</span>
        </div>

        <div className="p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="pixel-badge kd-accent-btn flex h-14 w-14 animate-pulse items-center justify-center">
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
                ? 'Buat akun baru terisolasi'
                : 'Reset PIN akun dengan Recovery Code'}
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
              <div>{successMsg}</div>
              {newRecoveryCode && (
                <div className="mt-1.5 select-all bg-black/25 px-2 py-1 tracking-widest">
                  {newRecoveryCode}
                </div>
              )}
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
                className="pixel-input kd-surface-alt w-full py-2.5 pl-9 pr-3 text-sm font-bold transition placeholder:opacity-45 focus:outline-none focus:ring-2 focus:ring-[var(--kd-accent)]/60"
              />
            </div>
          </div>

          {showInviteInput && (
            <div>
              <label
                htmlFor="app-invite-input"
                className="mb-1.5 block text-xs font-bold uppercase opacity-80"
              >
                {isResetMode ? 'Recovery Code' : 'Kode Undangan'}
              </label>
              <div className="relative flex items-center">
                <KeyRound className="pointer-events-none absolute left-3 h-4 w-4 opacity-55" />
                <input
                  id="app-invite-input"
                  type={isResetMode ? 'text' : 'password'}
                  autoComplete="off"
                  value={inviteCode}
                  onChange={handleInviteCodeChange}
                  placeholder={isResetMode ? 'XXXX-XXXX-XXXX' : 'Masukkan kode undangan'}
                  aria-label={isResetMode ? 'Recovery Code' : 'Kode Undangan'}
                  className="pixel-input kd-surface-alt w-full py-2.5 pl-9 pr-3 text-sm font-bold transition placeholder:opacity-45 focus:outline-none focus:ring-2 focus:ring-[var(--kd-accent)]/60"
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
                className="pixel-input kd-surface-alt w-full px-11 py-2.5 text-center text-lg font-bold tracking-[0.35em] tabular-nums transition placeholder:tracking-[0.35em] placeholder:opacity-45 focus:outline-none focus:ring-2 focus:ring-[var(--kd-accent)]/60"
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
              submitting ||
              !username ||
              !pin ||
              (showInviteInput && !inviteCode)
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
            <button
              type="button"
              disabled={submitting}
              onClick={handlePasskeyLogin}
              className="pixel-btn-sm kd-surface-alt flex w-full items-center justify-center gap-2 py-3 font-mono text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Fingerprint className="h-4 w-4 text-emerald-500" />
              <span>{submitting ? 'Memverifikasi Sidik Jari...' : 'Sidik Jari'}</span>
            </button>
          )}

          {tab === 'login' && (
            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={() => switchTab('reset')}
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
                onClick={() => switchTab('login')}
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
    </div>
  );
}
