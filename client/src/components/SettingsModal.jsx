import React, { useEffect, useState } from 'react';
import { Check, ChevronRight, Lock, RefreshCw, Shield, UserRoundPen, X } from 'lucide-react';
import { THEMES } from '../lib/themes';
import useSwipeDismiss from '../hooks/useSwipeDismiss';

export default function SettingsModal({
  isOpen,
  onClose,
  username,
  displayName,
  isOwner,
  theme,
  onSelectTheme,
  onEditAccount,
  onOpenPinSecurity,
  onOpenAdmin,
  onReconcileWallets,
}) {
  const { sheetRef, handleProps, sheetProps } = useSwipeDismiss(onClose, isOpen);
  const [confirmReconcile, setConfirmReconcile] = useState(false);
  const [reconciling, setReconciling] = useState(false);
  const [reconcileError, setReconcileError] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setConfirmReconcile(false);
      setReconciling(false);
      setReconcileError('');
      return undefined;
    }
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  async function handleConfirmReconcile() {
    if (!onReconcileWallets || reconciling) return;
    setReconciling(true);
    setReconcileError('');
    try {
      await onReconcileWallets();
      setConfirmReconcile(false);
      onClose();
    } catch (err) {
      setReconcileError(err?.message || 'Gagal menghitung ulang saldo dompet.');
    } finally {
      setReconciling(false);
    }
  }

  if (!isOpen) return null;

  const identityLabel = displayName || username || 'Pengguna';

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
        aria-labelledby="settings-modal-title"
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
          <div>
            <h2 id="settings-modal-title" className="font-pixel text-xs uppercase sm:text-sm">
              Pengaturan
            </h2>
            <p className="mt-1 font-mono text-xs opacity-70">
              {identityLabel}
              {username && displayName ? ` (@${username})` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
            className="pixel-btn-sm kd-surface-alt p-1.5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <section className="mt-5 font-mono" aria-labelledby="settings-theme-heading">
          <h3 id="settings-theme-heading" className="mb-2 text-xs font-bold uppercase opacity-80">
            Tema Tampilan
          </h3>
          <div
            role="radiogroup"
            aria-label="Pilih tema tampilan"
            className="grid grid-cols-2 gap-2"
          >
            {THEMES.map((item) => {
              const isSelected = item.id === theme;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onSelectTheme(item.id)}
                  className={`pixel-card-sm kd-surface-alt flex flex-col items-start gap-2 px-3 py-3 text-left transition ${
                    isSelected
                      ? 'border-2 border-emerald-400 bg-emerald-500/10'
                      : 'hover:opacity-90'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="flex shrink-0 gap-1" aria-hidden="true">
                      {item.swatches.slice(0, 3).map((swatch) => (
                        <span
                          key={swatch}
                          className="h-3.5 w-3.5 rounded-full border border-white/25"
                          style={{ backgroundColor: swatch }}
                        />
                      ))}
                    </span>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                    )}
                  </div>
                  <span className="text-xs font-bold">
                    {item.id === '8bit' ? 'Retro 8-Bit' : 'Modern Aura'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-5 space-y-2 font-mono" aria-label="Akun dan akses">
          <h3 className="mb-2 text-xs font-bold uppercase opacity-80">Akun</h3>

          <button
            type="button"
            onClick={() => {
              onClose();
              onEditAccount?.();
            }}
            className="pixel-card-sm kd-surface-alt flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition hover:opacity-90"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <UserRoundPen className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold">Ubah Akun</p>
                <p className="truncate text-[11px] opacity-65">Nama tampilan & username</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenPinSecurity?.();
            }}
            className="pixel-card-sm kd-surface-alt flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition hover:opacity-90"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Lock className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold">PIN & Keamanan</p>
                <p className="truncate text-[11px] opacity-65">Ubah PIN & kode pemulihan</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
          </button>

          {isOwner && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAdmin?.();
              }}
              className="pixel-card-sm kd-surface-alt flex w-full items-center justify-between gap-3 border-emerald-500/30 px-3.5 py-3 text-left transition hover:opacity-90"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <Shield className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold">Owner Admin Panel</p>
                  <p className="truncate text-[11px] opacity-65">Kelola pengguna & reset PIN</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
            </button>
          )}
        </section>

        {onReconcileWallets && (
          <section className="mt-5 space-y-2 font-mono" aria-label="Dompet dan data">
            <h3 className="mb-2 text-xs font-bold uppercase opacity-80">Dompet & Data</h3>
            {!confirmReconcile ? (
              <button
                type="button"
                onClick={() => {
                  setReconcileError('');
                  setConfirmReconcile(true);
                }}
                className="pixel-card-sm kd-surface-alt flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition hover:opacity-90"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <RefreshCw className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold">Hitung Ulang Saldo Dompet</p>
                    <p className="truncate text-[11px] opacity-65">Sinkronkan saldo dengan riwayat D1</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
              </button>
            ) : (
              <div className="pixel-card-sm kd-surface-alt space-y-2.5 border-emerald-500/40 px-3.5 py-3">
                <p className="text-[11px] leading-relaxed opacity-85">
                  Hitung ulang saldo semua dompet berdasarkan riwayat transaksi valid di server D1?
                </p>
                {reconcileError && (
                  <p className="text-[11px] font-bold text-rose-400">{reconcileError}</p>
                )}
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={reconciling}
                    onClick={() => {
                      setConfirmReconcile(false);
                      setReconcileError('');
                    }}
                    className="pixel-btn-sm kd-surface px-3 py-1.5 text-[11px] font-bold disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={reconciling}
                    onClick={handleConfirmReconcile}
                    className="pixel-btn-sm kd-accent-btn px-3 py-1.5 text-[11px] font-bold disabled:opacity-50"
                  >
                    {reconciling ? 'Menghitung...' : 'Ya, Hitung Ulang'}
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        <div className="mt-5 flex items-center justify-end border-t border-current/10 pt-3 font-mono">
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn-sm kd-surface-alt px-3.5 py-2 text-xs font-bold"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
