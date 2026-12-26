import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Check, RotateCcw, Save, Upload, Wallet, X } from 'lucide-react';
import { THEMES } from '../lib/themes';
import { updateAvatar } from '../lib/api';
import { normalizeAvatarValue } from '../lib/offlineDb.ts';

const AvatarCropper = lazy(() => import('./AvatarCropper'));

const PRESET_SPECS = [
  {
    id: 'gold-crown',
    label: 'Gold',
    bg: '#18181b',
    fg: '#d4af37',
    accent: '#fef08a',
    pattern: [
      '00000000',
      '01011010',
      '01111110',
      '01211210',
      '01111110',
      '01111110',
      '00000000',
      '00000000',
    ],
  },
  {
    id: 'cyber-bot',
    label: 'Cyber',
    bg: '#0f172a',
    fg: '#22d3ee',
    accent: '#f472b6',
    pattern: [
      '00011000',
      '00111100',
      '01111110',
      '01211210',
      '01111110',
      '01122110',
      '00111100',
      '00000000',
    ],
  },
  {
    id: 'emerald-slime',
    label: 'Slime',
    bg: '#064e3b',
    fg: '#34d399',
    accent: '#ecfdf5',
    pattern: [
      '00000000',
      '00111100',
      '01111110',
      '01211210',
      '01111110',
      '01111110',
      '00111100',
      '00000000',
    ],
  },
  {
    id: 'crimson-oni',
    label: 'Oni',
    bg: '#1f0909',
    fg: '#ef4444',
    accent: '#fde047',
    pattern: [
      '01000010',
      '01111110',
      '01111110',
      '01211210',
      '01111110',
      '01222210',
      '00111100',
      '00000000',
    ],
  },
  {
    id: 'retro-coin',
    label: 'Coin',
    bg: '#1e1b4b',
    fg: '#facc15',
    accent: '#fef9c3',
    pattern: [
      '00111100',
      '01122110',
      '01211210',
      '01211210',
      '01211210',
      '01122110',
      '00111100',
      '00000000',
    ],
  },
  {
    id: 'paper-cat',
    label: 'Cat',
    bg: '#fef3c7',
    fg: '#1f2937',
    accent: '#f43f5e',
    pattern: [
      '01000010',
      '01100110',
      '01111110',
      '01211210',
      '01122110',
      '00111100',
      '00000000',
      '00000000',
    ],
  },
];

function renderPresetDataUrl(spec) {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = spec.bg;
  ctx.fillRect(0, 0, 64, 64);

  const cell = 8;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const ch = spec.pattern[y][x];
      if (ch === '0') continue;
      ctx.fillStyle = ch === '2' ? spec.accent : spec.fg;
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  return canvas.toDataURL('image/png');
}

export default function AvatarModal({
  isOpen,
  onClose,
  username,
  currentAvatarUrl,
  onSaved,
  theme,
  onSelectTheme,
}) {
  const [draftAvatar, setDraftAvatarState] = useState(() =>
    normalizeAvatarValue(currentAvatarUrl)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [cropSource, setCropSource] = useState(null);
  const fileInputRef = useRef(null);

  function setDraftAvatar(value) {
    setDraftAvatarState(normalizeAvatarValue(value));
  }

  const presets = useMemo(
    () =>
      PRESET_SPECS.map((spec) => ({
        ...spec,
        dataUrl: renderPresetDataUrl(spec),
      })),
    []
  );

  useEffect(() => {
    if (isOpen) {
      setDraftAvatar(currentAvatarUrl);
      setError('');
      setCropSource(null);
    }
  }, [isOpen, currentAvatarUrl]);

  useEffect(() => {
    if (!cropSource) return undefined;
    return () => {
      try {
        URL.revokeObjectURL(cropSource);
      } catch (error) {
        console.warn('Gagal melepas URL gambar sementara.', error);
      }
    };
  }, [cropSource]);

  if (!isOpen) return null;

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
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

  function handleSaveAvatar() {
    return saveAvatar(draftAvatar);
  }

  async function handleSaveCroppedAvatar(avatar) {
    const safeAvatar = normalizeAvatarValue(avatar);
    setDraftAvatar(safeAvatar);
    return saveAvatar(safeAvatar);
  }

  async function handleCropConfirm(croppedAvatar) {
    return handleSaveCroppedAvatar(croppedAvatar);
  }

  function handleResetAvatar() {
    setDraftAvatar(null);
  }

  return (
    <div
      className="kd-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Profil dan Avatar"
    >
      <div className="pixel-card kd-surface relative max-h-[90vh] w-full max-w-md overflow-y-auto p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-current/15 pb-3">
          <div>
            <h2 className="font-pixel text-xs uppercase sm:text-sm">
              {cropSource ? 'Potong Foto' : 'Profil & Avatar'}
            </h2>
            {username && (
              <p className="mt-1 font-mono text-xs font-bold opacity-75">@{username}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal avatar"
            className="pixel-btn-sm kd-surface-alt p-1.5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 border-2 border-black/50 bg-rose-600 px-3 py-2 text-center font-mono text-xs font-bold text-white"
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
        <div className="mt-5 flex flex-col items-center gap-3">
          <div className="pixel-badge kd-accent-btn flex h-24 w-24 items-center justify-center overflow-hidden">
            {draftAvatar ? (
              <img
                src={draftAvatar}
                alt="Preview avatar"
                className="h-full w-full object-cover"
              />
            ) : (
              <Wallet className="h-10 w-10 stroke-[2.2]" />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 font-mono">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="pixel-btn-sm kd-surface-alt inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Foto</span>
            </button>

            <button
              type="button"
              onClick={() => handleResetAvatar()}
              className="pixel-btn-sm kd-surface-alt inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset ke Ikon Bawaan</span>
            </button>
          </div>
        </div>

        <div className="mt-5 font-mono">
          <div className="mb-2 text-xs font-bold uppercase opacity-80">
            Pilih Preset Pixel
          </div>
          <div className="grid grid-cols-6 gap-2">
            {presets.map((preset) => {
              const isSelected = draftAvatar === preset.dataUrl;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setDraftAvatar(preset.dataUrl)}
                  title={preset.label}
                  className={`pixel-card-sm overflow-hidden p-0.5 transition ${
                    isSelected ? 'ring-2 ring-current ring-offset-1' : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  <img
                    src={preset.dataUrl}
                    alt={preset.label}
                    className="aspect-square w-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>

        <section className="mt-5 font-mono" aria-labelledby="profile-theme-heading">
          <h3 id="profile-theme-heading" className="mb-2 text-xs font-bold uppercase opacity-80">
            TEMA TAMPILAN
          </h3>
          <div className="flex flex-col gap-2">
            {THEMES.map((item) => {
              const isSelected = item.id === theme;
              const label =
                item.id === 'gore-brutal'
                  ? 'Radikal Gore'
                  : item.id === 'solarpaper'
                    ? 'Solar Paper'
                    : 'Black Gothic';
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectTheme(item.id)}
                  className={`pixel-card-sm kd-surface-alt flex w-full items-center gap-3 px-3 py-3 text-left transition ${
                    isSelected
                      ? 'border-2 border-[color:var(--kd-accent)]'
                      : 'hover:opacity-90'
                  }`}
                >
                  <span className="flex shrink-0 gap-1" aria-hidden="true">
                    {item.swatches.slice(0, 3).map((swatch) => (
                      <span
                        key={swatch}
                        className="h-4 w-4 border border-current/40"
                        style={{ backgroundColor: swatch }}
                      />
                    ))}
                  </span>
                  <span className="whitespace-nowrap text-sm font-bold">{label}</span>
                  {isSelected && (
                    <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-[10px] font-bold uppercase text-[color:var(--kd-accent)]">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Aktif
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <div className="mt-5 flex items-center justify-between gap-2 font-mono">
          <a
            href="https://saweria.co/kawalduit"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs opacity-65 underline underline-offset-2 transition hover:opacity-100"
          >
            Traktir Kopi
          </a>
          <div className="flex items-center gap-2">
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
              onClick={() => void handleSaveAvatar()}
              className="pixel-btn kd-accent-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Avatar'}</span>
            </button>
          </div>
        </div>
          </>
        )}
      </div>
    </div>
  );
}
