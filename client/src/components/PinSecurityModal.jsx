import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Eye, EyeOff, KeyRound, Lock, X } from 'lucide-react';
import { changeUserPin, fetchAuthUser } from '../lib/api';
import { PIN_REGEX, validatePinStrength } from '../../../shared/pinValidation';
import useSwipeDismiss from '../hooks/useSwipeDismiss';

export default function PinSecurityModal({
  isOpen,
  onClose,
  recoveryCode: initialRecoveryCode = '',
  onRecoveryCodeLoaded,
}) {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [recoveryCode, setRecoveryCode] = useState(initialRecoveryCode || '');
  const [recoveryUnavailable, setRecoveryUnavailable] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const copyTimerRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const onLoadedRef = useRef(onRecoveryCodeLoaded);
  const { sheetRef, handleProps, sheetProps } = useSwipeDismiss(onClose, isOpen);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    onLoadedRef.current = onRecoveryCodeLoaded;
  }, [onRecoveryCodeLoaded]);

  useEffect(() => () => {
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
  }, []);

  useEffect(() => {
    if (initialRecoveryCode) {
      setRecoveryUnavailable(false);
      setRecoveryCode((prev) => (prev === initialRecoveryCode ? prev : initialRecoveryCode));
    }
  }, [initialRecoveryCode]);

  useEffect(() => {
    if (!isOpen) return undefined;
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setShowRecovery(false);
    setCopied(false);
    setError('');
    setNotice('');

    function onKeyDown(e) {
      if (e.key === 'Escape') onCloseRef.current?.();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || recoveryCode) return undefined;
    let active = true;
    setRecoveryUnavailable(false);
    fetchAuthUser()
      .then((user) => {
        if (!active) return;
        if (user?.recovery_code) {
          setRecoveryCode(user.recovery_code);
          onLoadedRef.current?.(user.recovery_code);
        } else {
          setRecoveryUnavailable(true);
        }
      })
      .catch(() => {
        if (active) setRecoveryUnavailable(true);
      });
    return () => {
      active = false;
    };
  }, [isOpen, recoveryCode]);

  if (!isOpen) return null;

  const sanitizeDigits = (value) => value.replace(/\D/g, '').slice(0, 6);

  async function handleChangePin(e) {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!PIN_REGEX.test(currentPin)) {
      setError('PIN saat ini harus berupa 4-6 digit angka.');
      return;
    }
    const pinCheck = validatePinStrength(newPin);
    if (!pinCheck.valid) {
      setError(pinCheck.error);
      return;
    }
    if (newPin !== confirmPin) {
      setError('Konfirmasi PIN baru tidak cocok.');
      return;
    }

    setSavingPin(true);
    try {
      await changeUserPin({ currentPin, newPin });
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setNotice('PIN berhasil diperbarui.');
    } catch (err) {
      setError(err.message || 'Gagal memperbarui PIN.');
    } finally {
      setSavingPin(false);
    }
  }

  async function handleCopy() {
    if (!recoveryCode) return;
    try {
      await navigator.clipboard.writeText(recoveryCode);
      setCopied(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onCloseRef.current?.();
      }}
      className="kd-modal-overlay-sheet kd-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-black/65 sm:items-center"
      role="presentation"
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pin-security-title"
        {...sheetProps}
        className="pixel-sheet kd-sheet-in relative max-h-[90vh] w-full max-w-md overflow-y-auto p-5 sm:p-6"
      >
        <div
          className="kd-sheet-handle -mx-5 -mt-5 px-5 pb-3 pt-4 sm:hidden"
          {...handleProps}
        >
          <div className="mx-auto h-1.5 w-12 rounded-full bg-current opacity-20" />
        </div>

        <div className="flex items-center justify-between border-b border-current/15 pb-3">
          <div className="flex items-center gap-2">
            <Lock className="kd-heading-accent h-4 w-4 stroke-[2.5]" />
            <h2 id="pin-security-title" className="font-pixel text-xs uppercase sm:text-sm">
              PIN & Keamanan
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onCloseRef.current?.()}
            aria-label="Tutup PIN dan keamanan"
            className="pixel-btn-sm kd-surface-alt p-1.5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-500/50 bg-rose-600 px-3 py-2 font-mono text-xs font-bold text-white"
          >
            {error}
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="mt-4 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 font-mono text-xs font-bold text-emerald-400"
          >
            {notice}
          </div>
        )}

        <form onSubmit={handleChangePin} className="mt-5 space-y-3 font-mono">
          <h3 className="text-xs font-bold uppercase opacity-80">Ubah PIN</h3>

          <input
            type="password"
            inputMode="numeric"
            pattern="[0-9]{4,6}"
            minLength={4}
            maxLength={6}
            autoComplete="current-password"
            value={currentPin}
            onChange={(e) => setCurrentPin(sanitizeDigits(e.target.value))}
            placeholder="PIN Saat Ini (4-6 digit)"
            aria-label="PIN Saat Ini"
            className="pixel-input kd-surface-alt w-full px-3.5 py-2.5 text-sm font-bold placeholder:font-normal placeholder:opacity-50 focus:outline-none"
          />

          <input
            type="password"
            inputMode="numeric"
            pattern="[0-9]{4,6}"
            minLength={4}
            maxLength={6}
            autoComplete="new-password"
            value={newPin}
            onChange={(e) => setNewPin(sanitizeDigits(e.target.value))}
            placeholder="PIN Baru (4-6 digit)"
            aria-label="PIN Baru"
            className="pixel-input kd-surface-alt w-full px-3.5 py-2.5 text-sm font-bold placeholder:font-normal placeholder:opacity-50 focus:outline-none"
          />

          <input
            type="password"
            inputMode="numeric"
            pattern="[0-9]{4,6}"
            minLength={4}
            maxLength={6}
            autoComplete="new-password"
            value={confirmPin}
            onChange={(e) => setConfirmPin(sanitizeDigits(e.target.value))}
            placeholder="Konfirmasi PIN Baru"
            aria-label="Konfirmasi PIN Baru"
            className="pixel-input kd-surface-alt w-full px-3.5 py-2.5 text-sm font-bold placeholder:font-normal placeholder:opacity-50 focus:outline-none"
          />

          <button
            type="submit"
            disabled={savingPin || currentPin.length < 4 || newPin.length < 4 || confirmPin.length < 4}
            className="pixel-btn kd-accent-btn w-full py-2.5 text-xs font-bold uppercase disabled:opacity-50"
          >
            {savingPin ? 'Menyimpan...' : 'Simpan PIN Baru'}
          </button>
        </form>

        <section className="mt-6 space-y-2.5 border-t border-current/15 pt-5 font-mono">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase opacity-80">
            <KeyRound className="h-4 w-4 shrink-0" />
            <span>Kode Pemulihan</span>
          </div>

          <div className="pixel-card-sm kd-surface-alt flex items-center justify-between gap-2 px-3.5 py-3">
            <span
              className={`text-base font-bold tracking-[0.2em] ${showRecovery ? 'select-all' : 'select-none'}`}
            >
              {recoveryCode
                ? showRecovery
                  ? recoveryCode
                  : '••••-••••'
                : recoveryUnavailable
                  ? 'Tidak tersedia'
                  : 'Memuat...'}
            </span>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                disabled={!recoveryCode}
                onClick={() => setShowRecovery((prev) => !prev)}
                aria-label={showRecovery ? 'Sembunyikan kode pemulihan' : 'Tampilkan kode pemulihan'}
                className="pixel-btn-sm kd-surface inline-flex h-8 w-8 items-center justify-center disabled:opacity-50"
              >
                {showRecovery ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                disabled={!recoveryCode}
                onClick={handleCopy}
                aria-label="Salin kode pemulihan"
                className="pixel-btn-sm kd-surface inline-flex h-8 items-center gap-1 px-2.5 text-xs font-bold disabled:opacity-50"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copied ? 'Tersalin' : 'Salin'}</span>
              </button>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed opacity-65">
            Kode ini diperbarui otomatis hanya saat Anda reset PIN lewat Lupa PIN atau di-reset darurat oleh admin.
          </p>
        </section>
      </div>
    </div>
  );
}
