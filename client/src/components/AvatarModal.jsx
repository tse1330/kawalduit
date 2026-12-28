import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ChevronRight, Moon, Pencil, RotateCcw, Save, Settings, Sun, Upload, Wallet, X } from 'lucide-react';
import { updateAvatar } from '../lib/api';
import { normalizeAvatarValue } from '../lib/offlineDb.ts';
import { isRetroTheme } from '../lib/themes';
import useSwipeDismiss from '../hooks/useSwipeDismiss';

const AvatarCropper = lazy(() => import('./AvatarCropper'));

export default function AvatarModal({
  isOpen,
  onClose,
  username,
  displayName,
  currentAvatarUrl,
  onSaved,
  theme = 'aura',
  auraMode = 'dark',
  onToggleAuraMode,
  onOpenSettings,
  onPrefetchSettings,
}) {
  const isRetro = isRetroTheme(theme);
  const isAuraLight = !isRetro && auraMode === 'light';
  const [draftAvatar, setDraftAvatarState] = useState(() =>
    normalizeAvatarValue(currentAvatarUrl)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [cropSource, setCropSource] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const fileInputRef = useRef(null);
  const menuRef = useRef(null);
  const { sheetRef, handleProps, sheetProps } = useSwipeDismiss(onClose, isOpen && !cropSource);

  function setDraftAvatar(value) {
    setDraftAvatarState(normalizeAvatarValue(value));
  }

  useEffect(() => {
    if (isOpen) {
      setDraftAvatar(currentAvatarUrl);
      setError('');
      setCropSource(null);
      setMenuOpen(false);
    }
  }, [isOpen, currentAvatarUrl]);

  useEffect(() => {
    if (!cropSource) return undefined;
    return () => {
      try {
        URL.revokeObjectURL(cropSource);
      } catch (err) {
        console.warn('Gagal melepas URL gambar sementara.', err);
      }
    };
  }, [cropSource]);

  useEffect(() => {
    if (!isOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        if (menuOpen) setMenuOpen(false);
        else onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, menuOpen, onClose]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    function onPointerDown(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [menuOpen]);

  if (!isOpen) return null;

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    setMenuOpen(false);
    if (!file) return;

    setError('');
    try {
      setCropSource(URL.createObjectURL(file));
    } catch (uploadError) {
      setError(uploadError.message || 'Gagal membuka gambar yang dipilih.');
    }
  }

  async function saveAvatar(avatar) {
    setSaving(true);
    setError('');
    try {
      const avatarToSave = normalizeAvatarValue(avatar);
      if (typeof avatarToSave === 'string' && avatarToSave.length > 40000) {
        throw new Error('Ukuran gambar setelah kompresi masih terlalu besar.');
      }
      const res = await updateAvatar(avatarToSave);
      onSaved(normalizeAvatarValue(res.avatarUrl));
      onClose();
      return true;
    } catch (err) {
      setError(err.message || 'Gagal menyimpan avatar.');
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleCropConfirm(croppedAvatar) {
    const safeAvatar = normalizeAvatarValue(croppedAvatar);
    setDraftAvatar(safeAvatar);
    return saveAvatar(safeAvatar);
  }

  function handleResetAvatar() {
    setMenuOpen(false);
    setDraftAvatar(null);
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="kd-modal-overlay-sheet kd-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-black/65 sm:items-center"
      role="presentation"
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label="Profil dan Avatar"
        {...sheetProps}
        className="pixel-sheet kd-sheet-in relative max-h-[90vh] w-full max-w-sm overflow-y-auto p-5 sm:p-6"
      >
        {!cropSource && (
          <div
            className="kd-sheet-handle -mx-5 -mt-5 px-5 pb-3 pt-4 sm:hidden"
            {...handleProps}
          >
            <div className="mx-auto h-1.5 w-12 rounded-full bg-current opacity-20" />
          </div>
        )}

          <div className="flex items-center justify-between gap-2">
            <div>
              {cropSource && (
                <h2 className="font-pixel text-xs uppercase sm:text-sm">
                  Potong Foto
                </h2>
              )}
            </div>
            <div className="flex items-center gap-2">
              {!cropSource && !isRetro && (
                <button
                  type="button"
                  onClick={onToggleAuraMode}
                  aria-label={isAuraLight ? 'Aktifkan mode gelap Aura' : 'Aktifkan mode terang Aura'}
                  title={isAuraLight ? 'Mode Gelap' : 'Mode Terang'}
                  className="kd-theme-toggle-btn pixel-btn-sm kd-surface-alt inline-flex h-8 w-8 shrink-0 items-center justify-center transition hover:opacity-90"
                >
                  <span className="kd-theme-toggle-icon" data-mode={auraMode}>
                    {isAuraLight ? (
                      <Sun className="h-4 w-4 stroke-[2]" />
                    ) : (
                      <Moon className="h-4 w-4 stroke-[2]" />
                    )}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup modal avatar"
                className="pixel-btn-sm kd-surface-alt p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-500/50 bg-rose-600 px-3 py-2 text-center font-mono text-xs font-bold text-white"
          >
            {error}
          </div>
        )}

        {cropSource ? (
          <Suspense
            fallback={
              <div className="mt-5 flex h-60 items-center justify-center font-mono text-xs opacity-70">
                Memuat pemotong foto...
              </div>
            }
          >
            <AvatarCropper
              src={cropSource}
              onCancel={() => {
                setCropSource(null);
                setError('');
              }}
              onConfirm={handleCropConfirm}
            />
          </Suspense>
        ) : (
          <>
            <div className="mt-6 flex flex-col items-center">
              <div ref={menuRef} className="relative">
                <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-emerald-500/40 bg-white/[0.06]">
                  {draftAvatar ? (
                    <img
                      src={draftAvatar}
                      alt="Preview avatar"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Wallet className="h-11 w-11 stroke-[2] opacity-85" />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Edit foto avatar"
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  title="Edit foto avatar"
                  className="kd-accent-btn absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[var(--kd-sheet-bg,var(--kd-surface))] shadow-md transition active:scale-95"
                >
                  <Pencil className="h-4 w-4 stroke-[2.3]" />
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {menuOpen && (
                  <div
                    role="menu"
                    className="kd-popover-in pixel-card-sm kd-surface absolute left-1/2 top-full z-20 mt-3 w-52 -translate-x-1/2 overflow-hidden p-1.5 font-mono shadow-xl"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        fileInputRef.current?.click();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-bold transition hover:bg-white/[0.08]"
                    >
                      <Upload className="h-4 w-4 shrink-0 text-emerald-400" />
                      <span>Upload Foto</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleResetAvatar}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-bold text-rose-400 transition hover:bg-rose-500/10"
                    >
                      <RotateCcw className="h-4 w-4 shrink-0" />
                      <span>Reset ke Ikon Bawaan</span>
                    </button>
                  </div>
                )}
              </div>

              {(displayName || username) && (
                <div className="mt-3 text-center font-mono">
                  <p className="text-xs font-bold leading-tight">
                    {displayName || username}
                  </p>
                  {username && (
                    <p className="mt-0.5 text-[11px] leading-tight opacity-60">
                      @{username}
                    </p>
                  )}
                </div>
              )}

              <p className="mt-1.5 text-center font-mono text-[11px] opacity-60">
                Ketuk ikon pensil untuk upload atau reset avatar
              </p>
            </div>

            <div className="mt-5 font-mono">
              <button
                type="button"
                onPointerDown={onPrefetchSettings}
                onTouchStart={onPrefetchSettings}
                onClick={() => {
                  onClose();
                  onOpenSettings?.();
                }}
                className="pixel-card-sm kd-surface-alt flex h-11 w-full items-center justify-between gap-2 px-3.5 text-left transition hover:opacity-90"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Settings className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
                  <span className="truncate text-xs font-bold">Pengaturan</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2 font-mono">
              <button
                type="button"
                onClick={onClose}
                className="pixel-btn-sm kd-surface-alt px-3.5 py-2 text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveAvatar(draftAvatar)}
                className="pixel-btn kd-accent-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Avatar'}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
