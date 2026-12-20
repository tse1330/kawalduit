import React, { useEffect, useState } from 'react';
import { Save, X } from 'lucide-react';
import { USERNAME_REGEX } from '../../../shared/pinValidation';
import { updateUsername } from '../lib/api';

const USERNAME_ERROR =
  'Username harus 3-24 karakter (huruf, angka, titik, underscore).';

export default function UsernameModal({ isOpen, username, onClose, onSaved }) {
  const [draftUsername, setDraftUsername] = useState(username || '');
  const [currentPin, setCurrentPin] = useState('');
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setDraftUsername(username || '');
      setCurrentPin('');
      setServerError('');
    }
  }, [isOpen, username]);

  if (!isOpen) return null;

  const normalizedUsername = draftUsername.trim();
  const validationError = !normalizedUsername
    ? 'Username wajib diisi.'
    : USERNAME_REGEX.test(normalizedUsername)
      ? ''
      : USERNAME_ERROR;

  async function handleSubmit(event) {
    event.preventDefault();
    if (validationError || !currentPin || normalizedUsername === username) return;

    setSaving(true);
    setServerError('');
    try {
      const result = await updateUsername(normalizedUsername, currentPin);
      onSaved(result.username);
      handleClose();
    } catch (error) {
      setServerError(error.message || 'Gagal mengubah username.');
    } finally {
      setSaving(false);
    }
  }

  function handleClose() {
    setCurrentPin('');
    setServerError('');
    onClose();
  }

  function handleUsernameChange(event) {
    setDraftUsername(event.target.value);
    setServerError('');
  }

  function handlePinChange(event) {
    setCurrentPin(event.target.value);
    setServerError('');
  }

  const canSave =
    !saving && !validationError && Boolean(currentPin) && normalizedUsername !== username;

  return (
    <div
      className="kd-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-[#0B090A]/80 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <section
        className="pixel-card kd-surface kd-username-modal relative w-full max-w-sm p-5"
        role="dialog"
        aria-modal="true"
        aria-labelledby="username-modal-title"
      >
        <div className="flex items-center justify-between border-b border-current/15 pb-3">
          <h2 id="username-modal-title" className="font-pixel text-xs uppercase">
            Ubah Username
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup modal username"
            className="pixel-btn-sm kd-surface-alt p-1.5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 font-mono">
          <label
            htmlFor="new-username"
            className="mb-1.5 block text-xs font-bold uppercase opacity-80"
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
            autoFocus
            maxLength={24}
            value={draftUsername}
            onChange={handleUsernameChange}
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
            onChange={handlePinChange}
            aria-describedby="current-pin-hint"
            className="pixel-input kd-surface-alt kd-username-input w-full px-3 py-2.5 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[var(--kd-accent)]/60"
          />
          <p id="current-pin-hint" className="mt-1.5 text-xs opacity-65">
            Masukkan PIN yang saat ini digunakan.
          </p>

          {serverError && (
            <div role="alert" className="mt-3 border border-rose-500/60 bg-rose-950/50 px-3 py-2 text-xs font-bold text-rose-200">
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
