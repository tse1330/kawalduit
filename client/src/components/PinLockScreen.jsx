import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coffee,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import {
  isNetworkError,
  registerAccount,
  resetUserPin,
  verifyCredentials,
} from '../lib/api';
import { PIN_REGEX, USERNAME_REGEX, validatePinStrength } from '../../../shared/pinValidation';
import { fetchLatestAppVersion, getInitialAppVersion } from '../lib/version';

export default function PinLockScreen({ onUnlock, theme = 'aura' }) {
  const [tab, setTab] = useState('login');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [newRecoveryCode, setNewRecoveryCode] = useState('');
  const [pendingRecovery, setPendingRecovery] = useState(null);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [appVersion, setAppVersion] = useState(() => getInitialAppVersion());
  const copyTimerRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetchLatestAppVersion().then((latest) => {
      if (active && latest && latest !== appVersion) {
        setAppVersion(latest);
      }
    });
    return () => {
      active = false;
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  function switchTab(nextTab, { nextSuccess = '', nextRecoveryCode = '' } = {}) {
    setTab(nextTab);
    setError('');
    setSuccessMsg(nextSuccess);
    setNewRecoveryCode(nextRecoveryCode);
    setPin('');
    setRecoveryCode('');
    setCopied(false);
  }

  function handleUsernameChange(e) {
    const cleaned = e.target.value.replace(/[^a-zA-Z0-9_.]/g, '').slice(0, 24);
    setUsername(cleaned);
    if (error) setError('');
    if (successMsg) setSuccessMsg('');
  }

  function handlePinChange(e) {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 6);
    setPin(digitsOnly);
    if (error) setError('');
    if (successMsg) setSuccessMsg('');
  }

  function handleRecoveryCodeChange(e) {
    setRecoveryCode(e.target.value.toUpperCase());
    if (error) setError('');
    if (successMsg) setSuccessMsg('');
  }

  async function handleCopyCode(code) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn('Gagal menyalin kode pemulihan.', err);
    }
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
        setError('Username harus 3-24 karakter (huruf, angka, titik, underscore).');
        return;
      }
      if (tab === 'reset' && !recoveryCode.trim()) {
        setError('Kode pemulihan wajib diisi.');
        return;
      }
      const pinCheck = validatePinStrength(pin);
      if (!pinCheck.valid) {
        setError(pinCheck.error);
        return;
      }
    } else if (!PIN_REGEX.test(pin)) {
      setError('PIN harus berupa 4-6 digit angka.');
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
          recoveryCode: recoveryCode.trim(),
          newPin: pin,
        });
        setUsername(cleanUser);
        setPendingRecovery({
          username: cleanUser,
          recoveryCode: res?.newRecoveryCode || '',
          mode: 'reset',
        });
        setPin('');
        setRecoveryCode('');
        setCopied(false);
        return;
      }

      if (tab === 'register') {
        const res = await registerAccount({
          username: cleanUser,
          pin,
        });
        setPendingRecovery({
          username: res.username,
          recoveryCode: res.recoveryCode,
          mode: 'register',
        });
        return;
      }

      const unlockedUser = await verifyCredentials(cleanUser, pin);
      onUnlock(unlockedUser);
    } catch (err) {
      if (isNetworkError(err)) {
        setError('Sedang offline — hubungkan internet untuk masuk');
        return;
      }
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

  if (pendingRecovery) {
    return (
      <div
        data-theme={theme}
        className="kd-lock-screen relative flex min-h-dvh items-center justify-center px-4"
      >
        <div className="gore-vignette pointer-events-none fixed inset-0 z-40" aria-hidden="true" />

        <div className="pixel-card kd-surface relative z-10 w-full max-w-sm p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="pixel-badge kd-accent-btn flex h-14 w-14 items-center justify-center">
              <ShieldAlert className="h-6 w-6 stroke-[2.5]" />
            </div>
            <h1 className="kd-heading-accent mt-5 font-pixel text-sm tracking-tight">
              {pendingRecovery.mode === 'reset'
                ? 'PIN BERHASIL DIRESET'
                : 'SIMPAN KODE PEMULIHAN'}
            </h1>
            <p className="mt-2 font-mono text-xs font-bold opacity-80">
              {pendingRecovery.mode === 'reset' ? (
                <>
                  Simpan kode pemulihan baru untuk akun{' '}
                  <span className="underline">@{pendingRecovery.username}</span> sebelum melanjutkan.
                </>
              ) : (
                <>
                  Simpan kode pemulihan ini untuk akun{' '}
                  <span className="underline">@{pendingRecovery.username}</span>. Gunakan jika suatu
                  saat lupa PIN.
                </>
              )}
            </p>
          </div>

          <div className="pixel-input kd-surface-alt mt-5 p-4 text-center">
            <div className="select-all font-mono text-xl font-bold tracking-[0.22em]">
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
              onClick={() => {
                const { username: confirmedUser, mode } = pendingRecovery;
                setPendingRecovery(null);
                setCopied(false);
                if (mode === 'reset') {
                  setUsername(confirmedUser);
                  switchTab('login', {
                    nextSuccess: 'PIN berhasil direset. Silakan masuk dengan PIN baru Anda.',
                  });
                } else {
                  onUnlock(confirmedUser);
                }
              }}
              className="pixel-btn kd-accent-btn flex w-full items-center justify-center gap-2 py-3 font-pixel text-xs uppercase"
            >
              <ShieldCheck className="h-4 w-4 stroke-[2.5]" />
              <span>Sudah Disimpan, Lanjut</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-theme={theme}
      className="kd-lock-screen kd-auth-gate relative flex min-h-dvh flex-col items-center px-4"
    >
      <div className="gore-vignette pointer-events-none fixed inset-0 z-40" aria-hidden="true" />

      <div className="pixel-card kd-surface relative z-10 my-auto w-full max-w-sm overflow-hidden p-0">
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
                  ? 'Buat akun baru terisolasi'
                  : 'Reset PIN akun dengan kode pemulihan'}
            </p>
          </div>

          {!isResetMode && (
            <div
              role="tablist"
              aria-label="Mode autentikasi"
              className="pixel-input kd-surface-alt kd-auth-segmented mt-5 font-mono text-xs font-bold"
            >
              <span
                aria-hidden="true"
                className="kd-auth-segmented-indicator kd-accent-btn"
                style={{
                  transform:
                    tab === 'register' ? 'translate3d(100%, 0, 0)' : 'translate3d(0%, 0, 0)',
                }}
              />
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'login'}
                onClick={() => switchTab('login')}
                className={`kd-auth-segmented-btn py-2 ${
                  tab === 'login' ? 'text-[#111827]' : 'opacity-75 hover:opacity-100'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'register'}
                onClick={() => switchTab('register')}
                className={`kd-auth-segmented-btn py-2 ${
                  tab === 'register' ? 'text-[#111827]' : 'opacity-75 hover:opacity-100'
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
                className="rounded-lg border-2 border-black/40 bg-emerald-600 px-3 py-2.5 text-center text-xs font-bold text-white"
              >
                <div>{successMsg}</div>
                {newRecoveryCode && (
                  <div className="mt-2 flex items-center justify-center gap-2 bg-black/25 px-2.5 py-1.5">
                    <span className="select-all text-sm tracking-[0.18em]">
                      {newRecoveryCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(newRecoveryCode)}
                      aria-label="Salin kode pemulihan baru"
                      className="rounded bg-white/20 p-1 transition hover:bg-white/30"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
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
                  placeholder={tab === 'register' ? 'huruf/angka/._' : 'Username'}
                  aria-label={tab === 'register' ? 'Username Baru' : 'Username'}
                  className="pixel-input kd-surface-alt w-full py-2.5 pl-9 pr-3 text-sm font-bold transition placeholder:opacity-45 focus:outline-none focus:ring-2 focus:ring-[var(--kd-accent)]/60"
                />
              </div>
            </div>

            {isResetMode && (
              <div>
                <label
                  htmlFor="app-recovery-code-input"
                  className="mb-1.5 block text-xs font-bold uppercase opacity-80"
                >
                  Kode Pemulihan
                </label>
                <div className="relative flex items-center">
                  <KeyRound className="pointer-events-none absolute left-3 h-4 w-4 opacity-55" />
                  <input
                    id="app-recovery-code-input"
                    type="text"
                    autoComplete="off"
                    value={recoveryCode}
                    onChange={handleRecoveryCodeChange}
                    placeholder="XXXX-XXXX"
                    aria-label="Kode Pemulihan"
                    className="pixel-input kd-surface-alt w-full py-2.5 pl-9 pr-3 text-sm font-bold uppercase transition placeholder:opacity-45 focus:outline-none focus:ring-2 focus:ring-[var(--kd-accent)]/60"
                  />
                </div>
                <p className="mt-1.5 text-[11px] opacity-65">
                  Kode pemulihan hilang? Hubungi admin untuk reset PIN darurat.
                </p>
              </div>
            )}

            <div>
              <label
                htmlFor="app-pin-input"
                className="mb-1.5 block text-xs font-bold uppercase opacity-80"
              >
                {tab === 'login'
                  ? 'PIN Akses (4-6 digit)'
                  : tab === 'register'
                    ? 'Buat PIN (4-6 digit)'
                    : 'PIN Baru (4-6 digit)'}
              </label>
              <div className="relative flex items-center">
                <input
                  id="app-pin-input"
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  pattern="[0-9]{4,6}"
                  minLength={4}
                  maxLength={6}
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
                pin.length < 4 ||
                (isResetMode && !recoveryCode)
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

            <div className="flex min-h-[28px] items-center justify-center pt-1">
              {tab === 'login' && (
                <button
                  type="button"
                  onClick={() => switchTab('reset')}
                  className="font-mono text-xs font-bold underline decoration-dotted underline-offset-4 opacity-75 transition hover:opacity-100"
                >
                  Lupa PIN?
                </button>
              )}

              {isResetMode && (
                <button
                  type="button"
                  onClick={() => switchTab('login')}
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-bold opacity-80 transition hover:opacity-100"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Kembali ke Login</span>
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      <footer className="kd-auth-footer relative z-10 mt-auto flex w-full items-center justify-center gap-3 border-t py-3 font-mono text-xs">
        <span>KawalDuit v{appVersion}</span>
        <span aria-hidden="true">·</span>
        <a
          href="https://github.com/tse1330/kawalduit/releases/latest"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 transition hover:opacity-100"
        >
          Download APK
        </a>
        <span aria-hidden="true">·</span>
        <a
          href="https://saweria.co/kawalduit"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 underline underline-offset-2 transition hover:opacity-100"
        >
          <Coffee className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Support</span>
        </a>
      </footer>
    </div>
  );
}
