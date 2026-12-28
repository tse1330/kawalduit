import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, RefreshCw, Shield, Users, X } from 'lucide-react';
import { adminResetUserPin, fetchAdminOverview } from '../lib/api';
import useSwipeDismiss from '../hooks/useSwipeDismiss';

export default function AdminModal({ isOpen, onClose }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [overview, setOverview] = useState(null);
  const [resettingId, setResettingId] = useState('');
  const [resetResult, setResetResult] = useState(null);
  const [copiedField, setCopiedField] = useState('');
  const copyTimerRef = useRef(null);
  const { sheetRef, handleProps, sheetProps } = useSwipeDismiss(onClose, isOpen);

  useEffect(() => () => {
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoading(true);
    setError('');
    setResetResult(null);

    fetchAdminOverview()
      .then((res) => {
        if (active) setOverview(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Gagal memuat data admin.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleResetUser(userId) {
    setResettingId(userId);
    setError('');
    setResetResult(null);
    try {
      const res = await adminResetUserPin(userId);
      setResetResult(res);
    } catch (err) {
      setError(err.message || 'Gagal mereset PIN pengguna.');
    } finally {
      setResettingId('');
    }
  }

  async function handleCopy(label, value) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedField(''), 1800);
    } catch {
      // Ignore clipboard errors
    }
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="kd-modal-overlay-sheet kd-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center"
      role="presentation"
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label="Panel Admin Owner"
        {...sheetProps}
        className="pixel-sheet kd-sheet-in relative max-h-[90vh] w-full max-w-lg overflow-y-auto p-5 sm:p-6"
      >
        <div
          className="kd-sheet-handle -mx-5 -mt-5 px-5 pb-3 pt-4 sm:hidden"
          {...handleProps}
        >
          <div className="mx-auto h-1.5 w-12 rounded-full bg-current opacity-20" />
        </div>
        <div className="flex items-center justify-between border-b border-current/15 pb-3">
          <div className="flex items-center gap-2">
            <Shield className="kd-heading-accent h-5 w-5 stroke-[2.5]" />
            <h2 className="font-pixel text-xs uppercase sm:text-sm">Panel Admin</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel admin"
            className="pixel-btn-sm kd-surface-alt p-1.5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {loading && (
          <div className="py-8 text-center font-mono text-xs font-bold opacity-75">
            Memuat data pengguna...
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 border-2 border-black/50 bg-rose-600 px-3 py-2 font-mono text-xs font-bold text-white"
          >
            {error}
          </div>
        )}

        {resetResult && (
          <div className="pixel-card-sm kd-surface-alt mt-4 space-y-2 p-3.5 font-mono text-xs">
            <div className="font-bold text-emerald-500">
              PIN @{resetResult.username} berhasil direset!
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>
                PIN Sementara:{' '}
                <strong className="select-all tracking-widest">{resetResult.tempPin}</strong>
              </span>
              <button
                type="button"
                onClick={() => handleCopy('pin', resetResult.tempPin)}
                className="pixel-btn-sm kd-surface inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold"
              >
                {copiedField === 'pin' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                <span>{copiedField === 'pin' ? 'Tersalin' : 'Salin'}</span>
              </button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>
                Recovery Baru:{' '}
                <strong className="select-all tracking-wider">
                  {resetResult.newRecoveryCode}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => handleCopy('recovery', resetResult.newRecoveryCode)}
                className="pixel-btn-sm kd-surface inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold"
              >
                {copiedField === 'recovery' ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                <span>{copiedField === 'recovery' ? 'Tersalin' : 'Salin'}</span>
              </button>
            </div>
          </div>
        )}

        {overview && (
          <div className="mt-4 space-y-4 font-mono">
            <div className="grid grid-cols-2 gap-3">
              <div className="pixel-card-sm kd-surface-alt p-3">
                <div className="text-[11px] font-bold uppercase opacity-70">Total Pengguna</div>
                <div className="mt-1 font-pixel text-base">{overview.totalUsers}</div>
              </div>
              <div className="pixel-card-sm kd-surface-alt p-3">
                <div className="text-[11px] font-bold uppercase opacity-70">Total Transaksi</div>
                <div className="mt-1 font-pixel text-base">{overview.totalTransactions}</div>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase opacity-80">
                <Users className="h-4 w-4" />
                <span>Daftar Akun</span>
              </div>
              <div className="space-y-2">
                {overview.users.map((u) => {
                  const isOwnerRow = u.id === 'niko';
                  const isBusy = resettingId === u.id;
                  return (
                    <div
                      key={u.id}
                      className="pixel-card-sm kd-surface-alt flex items-center justify-between gap-2 px-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-bold">
                          @{u.username}{' '}
                          {isOwnerRow && (
                            <span className="ml-1 bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-400">
                              OWNER
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] opacity-65">
                          Daftar: {u.created_at ? u.created_at.slice(0, 10) : '-'}
                        </div>
                      </div>

                      {!isOwnerRow && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleResetUser(u.id)}
                          className="pixel-btn-sm kd-accent-btn inline-flex shrink-0 items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold disabled:opacity-50"
                        >
                          <RefreshCw className={`h-3 w-3 ${isBusy ? 'animate-spin' : ''}`} />
                          <span>{isBusy ? 'Mereset...' : 'Reset PIN'}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
