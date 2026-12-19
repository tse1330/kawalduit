import React, { useState } from 'react';
import { Check, Fingerprint, Settings, X } from 'lucide-react';
import { enrollPasskey } from '../lib/api';

export default function SettingsModal({ isOpen, onClose }) {
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  async function handleEnroll() {
    setBusy(true);
    setError('');
    setStatus('');
    try {
      await enrollPasskey();
      setStatus('Sidik Jari berhasil diaktifkan.');
    } catch (err) {
      setError(err.message || 'Gagal mengaktifkan Sidik Jari.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 py-8">
      <button
        type="button"
        aria-label="Tutup pengaturan"
        className="absolute inset-0 bg-black/70"
        onClick={onClose}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Pengaturan"
        className="pixel-card kd-surface relative z-10 w-full max-w-md p-5"
      >
        <div className="flex items-center justify-between gap-3 border-b-2 border-current/20 pb-3">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            <h2 className="font-pixel text-xs uppercase sm:text-sm">Pengaturan</h2>
          </div>
          <button type="button" onClick={onClose} className="pixel-btn-sm kd-surface-alt p-2" aria-label="Tutup">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div className="kd-surface-alt border-2 border-current/20 p-4">
            <div className="flex items-start gap-3">
              <Fingerprint className="mt-0.5 h-6 w-6 shrink-0 text-emerald-500" />
              <div className="min-w-0 flex-1">
                <h3 className="font-mono text-sm font-bold">Akses Biometrik</h3>
                <p className="mt-1 text-xs opacity-75">
                  Gunakan sidik jari atau Face Unlock sebagai pengganti PIN.
                </p>
              </div>
            </div>
            {status && (
              <div className="mt-3 flex items-center gap-2 text-xs font-bold text-emerald-500">
                <Check className="h-4 w-4" />
                {status}
              </div>
            )}
            {error && (
              <div role="alert" className="mt-3 border-2 border-rose-500 px-3 py-2 text-xs font-bold text-rose-500">
                {error}
              </div>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={handleEnroll}
              className="pixel-btn kd-accent-btn mt-4 flex w-full items-center justify-center gap-2 py-3 font-mono text-xs font-bold disabled:opacity-50"
            >
              <Fingerprint className="h-4 w-4" />
              {busy ? 'Mendaftarkan...' : 'Aktifkan Sidik Jari'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
