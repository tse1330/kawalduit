import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Megaphone, RefreshCw, Shield, Trash2, Users, X } from 'lucide-react';
import {
  adminDeleteAnnouncement,
  adminDeleteUser,
  adminResetUserPin,
  adminSaveAnnouncement,
  fetchAdminOverview,
} from '../lib/api';
import useSwipeDismiss from '../hooks/useSwipeDismiss';

function formatRelativeTime(isoString) {
  if (!isoString) return '-';
  const timestamp = Date.parse(isoString);
  if (!Number.isFinite(timestamp)) return '-';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'baru saja';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}j lalu`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay}h lalu`;
  return isoString.slice(0, 10);
}

export default function AdminModal({ isOpen, onClose, onAnnouncementChange }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [overview, setOverview] = useState(null);
  const [resettingId, setResettingId] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [resetResult, setResetResult] = useState(null);
  const [copiedField, setCopiedField] = useState('');
  const [announcementDraft, setAnnouncementDraft] = useState('');
  const [savingAnnouncement, setSavingAnnouncement] = useState(false);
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
    setNotice('');
    setResetResult(null);
    setConfirmDeleteId('');

    fetchAdminOverview()
      .then((res) => {
        if (!active) return;
        setOverview(res);
        setAnnouncementDraft(res?.announcement?.message || '');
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
    setNotice('');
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

  async function handleDeleteUser(user) {
    setDeletingId(user.id);
    setError('');
    setNotice('');
    setResetResult(null);
    try {
      await adminDeleteUser(user.id);
      setConfirmDeleteId('');
      setOverview((prev) => {
        if (!prev) return prev;
        const nextUsers = prev.users.filter((entry) => entry.id !== user.id);
        return {
          ...prev,
          users: nextUsers,
          totalUsers: nextUsers.length,
          totalTransactions: Math.max(
            0,
            Number(prev.totalTransactions || 0) - Number(user.tx_count || 0)
          ),
        };
      });
      setNotice(`Akun @${user.username} berhasil dihapus.`);
    } catch (err) {
      setError(err.message || 'Gagal menghapus akun pengguna.');
    } finally {
      setDeletingId('');
    }
  }

  async function handleSaveAnnouncement(e) {
    e.preventDefault();
    setSavingAnnouncement(true);
    setError('');
    setNotice('');
    try {
      const res = await adminSaveAnnouncement(announcementDraft.trim());
      const nextAnnouncement = res?.announcement || null;
      setOverview((prev) => (prev ? { ...prev, announcement: nextAnnouncement } : prev));
      setAnnouncementDraft(nextAnnouncement?.message || '');
      onAnnouncementChange?.(nextAnnouncement);
      setNotice(nextAnnouncement ? 'Pengumuman global dipasang.' : 'Pengumuman global dihapus.');
    } catch (err) {
      setError(err.message || 'Gagal menyimpan pengumuman.');
    } finally {
      setSavingAnnouncement(false);
    }
  }

  async function handleClearAnnouncement() {
    setSavingAnnouncement(true);
    setError('');
    setNotice('');
    try {
      await adminDeleteAnnouncement();
      setOverview((prev) => (prev ? { ...prev, announcement: null } : prev));
      setAnnouncementDraft('');
      onAnnouncementChange?.(null);
      setNotice('Pengumuman global dihapus.');
    } catch (err) {
      setError(err.message || 'Gagal menghapus pengumuman.');
    } finally {
      setSavingAnnouncement(false);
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

        {notice && (
          <div
            role="status"
            className="mt-4 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 font-mono text-xs font-bold text-emerald-400"
          >
            {notice}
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

            <form
              onSubmit={handleSaveAnnouncement}
              className="pixel-card-sm kd-surface-alt space-y-2.5 p-3"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase opacity-85">
                <Megaphone className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Pengumuman Global</span>
              </div>
              <textarea
                rows={2}
                maxLength={240}
                value={announcementDraft}
                onChange={(e) => setAnnouncementDraft(e.target.value)}
                placeholder="Pesan singkat untuk semua pengguna..."
                className="pixel-input kd-surface w-full resize-none px-3 py-2 text-xs placeholder:opacity-50 focus:outline-none"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] opacity-60">
                  {announcementDraft.trim().length}/240
                </span>
                <div className="flex items-center gap-1.5">
                  {overview.announcement?.message && (
                    <button
                      type="button"
                      disabled={savingAnnouncement}
                      onClick={handleClearAnnouncement}
                      className="pixel-btn-sm kd-surface px-2.5 py-1.5 text-[11px] font-bold text-rose-400 disabled:opacity-50"
                    >
                      Hapus
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={savingAnnouncement}
                    className="pixel-btn-sm kd-accent-btn px-3 py-1.5 text-[11px] font-bold disabled:opacity-50"
                  >
                    {savingAnnouncement ? 'Menyimpan...' : 'Pasang'}
                  </button>
                </div>
              </div>
            </form>

            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase opacity-80">
                <Users className="h-4 w-4" />
                <span>Daftar Akun</span>
              </div>
              <div className="space-y-2">
                {overview.users.map((u) => {
                  const isOwnerRow = u.id === 'niko';
                  const isResetBusy = resettingId === u.id;
                  const isDeleteBusy = deletingId === u.id;
                  const isConfirmingDelete = confirmDeleteId === u.id;
                  const txCount = Number(u.tx_count || 0);
                  return (
                    <div
                      key={u.id}
                      className="pixel-card-sm kd-surface-alt space-y-2 px-3 py-2.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate font-bold">
                            @{u.username}{' '}
                            {isOwnerRow && (
                              <span className="ml-1 bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-400">
                                OWNER
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[10px] opacity-65">
                            {txCount} trx · Aktif {formatRelativeTime(u.last_active)} · Daftar{' '}
                            {u.created_at ? u.created_at.slice(0, 10) : '-'}
                          </div>
                        </div>

                        {!isOwnerRow && !isConfirmingDelete && (
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isResetBusy || isDeleteBusy}
                              onClick={() => handleResetUser(u.id)}
                              className="pixel-btn-sm kd-accent-btn inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-bold disabled:opacity-50"
                            >
                              <RefreshCw className={`h-3 w-3 ${isResetBusy ? 'animate-spin' : ''}`} />
                              <span>{isResetBusy ? '...' : 'Reset'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={isResetBusy || isDeleteBusy}
                              onClick={() => setConfirmDeleteId(u.id)}
                              aria-label={`Hapus akun @${u.username}`}
                              className="pixel-btn-sm kd-surface inline-flex items-center justify-center p-1.5 text-rose-400 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {!isOwnerRow && isConfirmingDelete && (
                        <div className="flex items-center justify-between gap-2 border-t border-current/15 pt-2">
                          <span className="text-[11px] font-bold text-rose-400">
                            Hapus @{u.username} & semua datanya?
                          </span>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isDeleteBusy}
                              onClick={() => setConfirmDeleteId('')}
                              className="pixel-btn-sm kd-surface px-2 py-1 text-[11px] font-bold disabled:opacity-50"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              disabled={isDeleteBusy}
                              onClick={() => handleDeleteUser(u)}
                              className="pixel-btn-sm bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white disabled:opacity-50"
                            >
                              {isDeleteBusy ? 'Menghapus...' : 'Ya, Hapus'}
                            </button>
                          </div>
                        </div>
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
