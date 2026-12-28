import React, { useEffect, useState } from 'react';
import { Save, X } from 'lucide-react';
import { USERNAME_REGEX } from '../../../shared/pinValidation';
import { updateUsername } from '../lib/api';
import useSwipeDismiss from '../hooks/useSwipeDismiss';

const USERNAME_ERROR =
  'Username harus 3-24 karakter (huruf, angka, titik, underscore).';

export default function UsernameModal({
  isOpen,
  username,
  displayName,
  onClose,
  onSaved,
}) {
  const [draftDisplayName, setDraftDisplayName] = useState(displayName || '');
  const [draftUsername, setDraftUsername] = useState(username || '');
  const [currentPin, setCurrentPin] = useState('');
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setDraftDisplayName(displayName || '');
      setDraftUsername(username || '');
      setCurrentPin('');
      setServerError('');
    }
  }, [isOpen, username, displayName]);

  useEffect(() => {
    if (!isOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const { sheetRef, handleProps, sheetProps } = useSwipeDismiss(onClose, isOpen);

  if (!isOpen) return null;

  const normalizedUsername = draftUsername.trim();
  const normalizedDisplayName = draftDisplayName.trim();
  const currentDisplayNormalized = String(displayName || '').trim();

  const validationError = !normalizedUsername
    ? 'Username wajib diisi.'
    : USERNAME_REGEX.test(normalizedUsername)
      ? ''
      : USERNAME_ERROR;

  const hasChanges =
    normalizedUsername !== username || normalizedDisplayName !== currentDisplayNormalized;

  async function handleSubmit(event) {
    event.preventDefault();
    if (validationError || !currentPin || !hasChanges) return;

    setSaving(true);
    setServerError('');
    try {
      const result = await updateUsername(
        normalizedUsername,
        currentPin,
        normalizedDisplayName
      );
      onSaved(result.username, result.displayName);
      handleClose();
    } catch (error) {
      setServerError(error.message || 'Gagal memperbarui akun.');
    } finally {
      setSaving(false);
    }
  }

  function handleClose() {
    setCurrentPin('');
    setServerError('');
    onClose();
  }

  const canSave = !saving && !validationError && Boolean(currentPin) && hasChanges;

  return (
    <div
      className="kd-modal-overlay-sheet kd-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <section
        ref={sheetRef}
        {...sheetProps}
        className="pixel-sheet kd-sheet-in kd-username-modal relative w-full max-w-sm p-5 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="username-modal-title"
      >
        <div
          className="kd-sheet-handle -mx-5 -mt-5 px-5 pb-3 pt-4 sm:hidden"
          {...handleProps}
        >
          <div className="mx-auto h-1.5 w-12 rounded-full bg-current opacity-20" />
        </div>

        <div className="flex items-center justify-between border-b border-current/15 pb-3">
          <h2 id="username-modal-title" className="font-pixel text-xs uppercase">
            Ubah Akun
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup modal ubah akun"
            className="pixel-btn-sm kd-surface-alt p-1.5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 font-mono">
          <label
            htmlFor="display-name-input"
            className="mb-1.5 block text-xs font-bold uppercase opacity-80"
          >
            Nama
          </label>
          <input
            id="display-name-input"
            type="text"
            autoComplete="name"
            autoFocus
            maxLength={40}
            value={draftDisplayName}
            onChange={(e) => {
              setDraftDisplayName(e.target.value);
              setServerError('');
            }}
            placeholder="Nama tampilan kamu"
            className="pixel-input kd-surface-alt kd-username-input w-full px-3 py-2.5 text-sm font-bold placeholder:font-normal placeholder:opacity-50 focus:outline-none focus:ring-2 focus:ring-[var(--kd-accent)]/60"
          />
          <p className="mt-1.5 text-xs opacity-65">
            Ditampilkan di header. Kosongkan untuk pakai username.
          </p>

          <label
            htmlFor="new-username"
            className="mb-1.5 mt-4 block text-xs font-bold uppercase opacity-80"
          >
            Username baru
          </label>
          <input
            id="new-username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={24}
            value={draftUsername}
            onChange={(e) => {
              setDraftUsername(e.target.value);
              setServerError('');
            }}
            aria-invalid={Boolean(validationError)}
            aria-describedby="username-validation"
            className="pixel-input kd-surface-alt kd-username-input w-full px-3 py-2.5 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[var(--kd-accent)]/60"
          />
          <p
            id="username-validation"
            className={`mt-1.5 min-h-4 text-xs ${
              validationError ? 'font-bold text-rose-400' : 'opacity-65'
            }`}
          >
            {validationError || '3-24 karakter: huruf, angka, titik, atau underscore.'}
          </p>

          <label
            htmlFor="current-pin"
            className="mb-1.5 mt-4 block text-xs font-bold uppercase opacity-80"
          >
            PIN Saat Ini
          </label>
          <input
            id="current-pin"
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            value={currentPin}
            onChange={(e) => {
              setCurrentPin(e.target.value);
              setServerError('');
            }}
            aria-describedby="current-pin-hint"
            className="pixel-input kd-surface-alt kd-username-input w-full px-3 py-2.5 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[var(--kd-accent)]/60"
          />
          <p id="current-pin-hint" className="mt-1.5 text-xs opacity-65">
            Wajib untuk verifikasi perubahan akun.
          </p>

          {serverError && (
            <div role="alert" className="mt-3 rounded-xl border border-rose-500/60 bg-rose-950/50 px-3 py-2 text-xs font-bold text-rose-200">
              {serverError}
            </div>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="pixel-btn-sm kd-surface-alt px-3.5 py-2 text-xs font-bold"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!canSave}
              className="pixel-btn kd-accent-btn kd-username-save inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Menyimpan...' : 'Simpan'}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
