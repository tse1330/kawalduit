import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Lock, Pencil, Shield, Wallet } from 'lucide-react';
import { getThemeMeta, THEMES } from '../lib/themes';
import { GothicCrestSvg } from './PixelArt';
import SyncStatusIndicator from './SyncStatusIndicator';

export default function Header({
  onLock,
  theme,
  onSelectTheme,
  idleSecondsLeft,
  username,
  avatarUrl,
  isOwner,
  onOpenAdmin,
  onOpenAvatarModal,
  onEditUsername,
  isOffline,
  isSyncing,
  pendingCount,
  syncingCount,
  onSync,
}) {
  const activeTheme = getThemeMeta(theme);
  const isBlackGothic = theme === 'black-gothic';
  const showAutoLockWarning = typeof idleSecondsLeft === 'number' && idleSecondsLeft <= 10;
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const themeMenuRef = useRef(null);

  useEffect(() => {
    if (!themeMenuOpen) return undefined;
    function handleOutsideClick(event) {
      if (themeMenuRef.current && !themeMenuRef.current.contains(event.target)) {
        setThemeMenuOpen(false);
      }
    }
    function handleEscape(event) {
      if (event.key === 'Escape') {
        setThemeMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [themeMenuOpen]);

  return (
    <header className="kd-header sticky top-0 z-30 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenAvatarModal}
            title="Ubah avatar"
            aria-label="Ubah avatar"
            className={`pixel-badge flex h-10 w-10 cursor-pointer items-center justify-center overflow-hidden p-0 transition hover:opacity-85 ${
              isBlackGothic
                ? 'kd-gothic-icon-frame kd-surface'
                : 'kd-accent-btn'
            }`}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={`Avatar @${username || 'user'}`}
                className="h-full w-full object-cover"
              />
            ) : isBlackGothic ? (
              <GothicCrestSvg className="h-8 w-8" />
            ) : (
              <Wallet className="h-5 w-5 stroke-[2.5]" />
            )}
          </button>
          <div>
            <h1 className="kd-heading-accent font-pixel text-xs tracking-tight sm:text-sm">
              KAWALDUIT
            </h1>
            <p
              className={`font-mono text-[11px] font-bold uppercase tracking-wider ${
                isBlackGothic ? 'block' : 'hidden opacity-75 sm:block'
              }`}
            >
              {isBlackGothic ? 'BLACK GOTHIC' : activeTheme.shortName}
            </p>
          </div>
          <SyncStatusIndicator
            isOffline={isOffline}
            isSyncing={isSyncing}
            pendingCount={pendingCount}
            syncingCount={syncingCount}
            onSync={onSync}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Compact Theme Dropdown */}
          <div ref={themeMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setThemeMenuOpen((prev) => !prev)}
              title={`Tema: ${activeTheme.name}`}
              aria-label={`Pilih tema (aktif: ${activeTheme.name})`}
              aria-expanded={themeMenuOpen}
              aria-haspopup="listbox"
              className="pixel-btn-sm kd-surface flex items-center gap-1.5 px-2 py-2 transition"
            >
              <span
                className="h-3.5 w-3.5 border border-black/40 dark:border-white/30"
                style={{ backgroundColor: activeTheme.swatches[1] || activeTheme.swatches[0] }}
              />
              <ChevronDown
                className={`h-3.5 w-3.5 stroke-[2.5] transition-transform ${
                  themeMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {themeMenuOpen && (
              <div
                role="listbox"
                aria-label="Pilihan Tema"
                className="pixel-card kd-surface absolute left-0 z-50 mt-2 max-h-[calc(100dvh-5rem)] w-48 max-w-[calc(100vw-24px)] overflow-y-auto p-1.5 shadow-lg sm:left-auto sm:right-0"
              >
                <div className="space-y-1">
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
                            : 'kd-surface-alt opacity-85 hover:opacity-100'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span
                            className="h-3.5 w-3.5 shrink-0 border border-black/40 dark:border-white/30"
                            style={{ backgroundColor: item.swatches[1] || item.swatches[0] }}
                          />
                          <span className="truncate">{item.name}</span>
                        </span>
                        {isSelected && <Check className="h-3.5 w-3.5 shrink-0 stroke-[2.5]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {username && (
            <button
              type="button"
              onClick={onEditUsername}
              className="pixel-badge kd-surface-alt inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-xs font-bold transition hover:opacity-85"
              title="Ubah username"
              aria-label={`Ubah username ${username}`}
            >
              @{username}
              <Pencil className="h-3 w-3 opacity-60" aria-hidden="true" />
            </button>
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
            className={`pixel-btn-sm kd-lock-btn inline-flex items-center gap-1.5 px-2.5 py-2 font-mono text-xs font-bold sm:px-3 ${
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
