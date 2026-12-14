import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Lock,
  Palette,
  Shield,
  Wallet,
} from 'lucide-react';
import { formatMonthLabel, shiftMonth } from '../lib/format';
import { getThemeMeta, THEMES } from '../lib/themes';

export default function Header({
  month,
  onMonthChange,
  onExportCsv,
  exporting,
  onLock,
  theme,
  onSelectTheme,
  idleSecondsLeft,
  username,
  isOwner,
  onOpenAdmin,
}) {
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const activeTheme = getThemeMeta(theme);
  const showAutoLockWarning = typeof idleSecondsLeft === 'number' && idleSecondsLeft <= 10;

  useEffect(() => {
    if (!themeMenuOpen) return;
    function handleOutsideClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setThemeMenuOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') setThemeMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [themeMenuOpen]);

  return (
    <header className="kd-header sticky top-0 z-30 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="pixel-badge kd-accent-btn flex h-10 w-10 items-center justify-center">
            <Wallet className="h-5 w-5 stroke-[2.5]" />
          </div>
          <div>
            <h1 className="kd-heading-accent font-pixel text-xs tracking-tight sm:text-sm">
              KAWALDUIT
            </h1>
            <p className="hidden font-mono text-[11px] font-bold uppercase tracking-wider opacity-75 sm:block">
              {activeTheme.shortName}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="pixel-card-sm kd-surface flex items-center p-0.5">
            <button
              type="button"
              onClick={() => onMonthChange(shiftMonth(month, -1))}
              aria-label="Bulan sebelumnya"
              className="p-1.5 transition hover:opacity-75"
            >
              <ChevronLeft className="h-4 w-4 stroke-[2.5]" />
            </button>
            <label className="relative flex cursor-pointer items-center px-2 font-mono text-xs font-bold sm:px-2.5 sm:text-sm">
              <span>{formatMonthLabel(month)}</span>
              <input
                type="month"
                value={month}
                onChange={(e) => e.target.value && onMonthChange(e.target.value)}
                aria-label="Pilih bulan dan tahun"
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
            <button
              type="button"
              onClick={() => onMonthChange(shiftMonth(month, 1))}
              aria-label="Bulan berikutnya"
              className="p-1.5 transition hover:opacity-75"
            >
              <ChevronRight className="h-4 w-4 stroke-[2.5]" />
            </button>
          </div>

          {/* Multi-Theme Switcher Dropdown */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setThemeMenuOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={themeMenuOpen}
              aria-label="Pilih Tema"
              className="pixel-btn-sm kd-surface inline-flex items-center gap-1.5 px-2.5 py-2 font-mono text-xs font-bold sm:px-3"
            >
              <Palette className="kd-heading-accent h-4 w-4 stroke-[2.5]" />
              <span className="hidden sm:inline">Tema</span>
              <span className="flex items-center gap-0.5" aria-hidden="true">
                {activeTheme.swatches.map((hex) => (
                  <span
                    key={hex}
                    className="h-2.5 w-2.5 border border-current/40"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${themeMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {themeMenuOpen && (
              <div
                role="listbox"
                aria-label="Daftar tema visual"
                className="pixel-card kd-surface absolute right-0 z-50 mt-2 w-60 p-1.5"
              >
                <div className="border-b border-current/15 px-2.5 py-1.5 font-pixel text-[9px] uppercase opacity-75">
                  Pilih Tema Visual
                </div>
                <div className="mt-1 space-y-1">
                  {THEMES.map((item) => {
                    const isSelected = item.id === activeTheme.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onSelectTheme(item.id);
                          setThemeMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left font-mono text-xs font-bold transition ${
                          isSelected
                            ? 'kd-accent-btn'
                            : 'hover:bg-black/10 dark:hover:bg-white/10'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="flex shrink-0 items-center gap-0.5" aria-hidden="true">
                            {item.swatches.map((hex) => (
                              <span
                                key={hex}
                                className="h-3 w-3 border border-black/40 dark:border-white/30"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </span>
                          <span className="truncate">{item.name}</span>
                        </div>
                        {isSelected && <Check className="h-3.5 w-3.5 shrink-0 stroke-[3]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={exporting}
            className="pixel-btn-sm kd-surface-alt inline-flex items-center gap-1.5 px-2.5 py-2 font-mono text-xs font-bold disabled:opacity-50 sm:px-3"
          >
            <Download className="h-4 w-4 stroke-[2.5]" />
            <span className="hidden sm:inline">CSV</span>
          </button>

          {username && (
            <span
              className="pixel-badge kd-surface-alt inline-flex items-center px-2.5 py-1.5 font-mono text-xs font-bold"
              title={`Masuk sebagai @${username}`}
            >
              @{username}
            </span>
          )}

          {isOwner && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="pixel-btn-sm kd-surface inline-flex items-center gap-1.5 px-2.5 py-2 font-mono text-xs font-bold sm:px-3"
              title="Panel Admin Owner"
            >
              <Shield className="kd-heading-accent h-4 w-4 stroke-[2.5]" />
              <span className="hidden sm:inline">Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={onLock}
            title={
              showAutoLockWarning
                ? `Layar terkunci otomatis dalam ${idleSecondsLeft} detik`
                : 'Kunci'
            }
            aria-label={showAutoLockWarning ? `Kunci (${idleSecondsLeft}s)` : 'Kunci'}
            className={`pixel-btn-sm inline-flex items-center gap-1.5 px-2.5 py-2 font-mono text-xs font-bold sm:px-3 ${
              showAutoLockWarning
                ? 'animate-pulse bg-rose-600 text-white'
                : 'bg-rose-400 text-[#111827] dark:bg-rose-500 dark:text-white'
            }`}
          >
            <Lock className="h-4 w-4 stroke-[2.5]" />
            <span className="hidden sm:inline">
              {showAutoLockWarning ? `Kunci (${idleSecondsLeft}s)` : 'Kunci'}
            </span>
            {showAutoLockWarning && (
              <span className="font-pixel text-[9px] sm:hidden">{idleSecondsLeft}s</span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
