import React, { useEffect } from 'react';
import { Check, X } from 'lucide-react';
import { getThemeMeta, THEMES } from '../lib/themes';

export default function SettingsModal({ isOpen, theme, onClose, onSelectTheme }) {
  const activeTheme = getThemeMeta(theme);

  useEffect(() => {
    if (!isOpen) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="pixel-card kd-surface w-full max-w-lg rounded-t-xl p-5 shadow-2xl sm:rounded-xl sm:p-6"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="settings-modal-title" className="font-pixel text-sm font-bold">
              Pengaturan Tampilan
            </h2>
            <p className="mt-1 font-mono text-xs opacity-70">
              Tema aktif: {activeTheme.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
            className="pixel-btn-sm kd-surface-alt p-2"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid max-h-[60dvh] grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
          {THEMES.map((item) => {
            const isSelected = item.id === activeTheme.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectTheme(item.id)}
                className={`pixel-card flex items-center justify-between gap-3 p-3 text-left transition ${
                  isSelected
                    ? 'kd-accent-btn'
                    : 'kd-surface-alt opacity-85 hover:opacity-100'
                }`}
              >
                <span className="min-w-0">
                  <span className="mb-2 flex gap-1.5" aria-hidden="true">
                    {item.swatches.map((swatch) => (
                      <span
                        key={swatch}
                        className="h-3.5 w-3.5 rounded-full border border-black/30 dark:border-white/30"
                        style={{ backgroundColor: swatch }}
                      />
                    ))}
                  </span>
                  <span className="block truncate font-mono text-xs font-bold">
                    {item.name}
                  </span>
                </span>
                {isSelected && <Check className="h-4 w-4 shrink-0 stroke-[2.5]" />}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
