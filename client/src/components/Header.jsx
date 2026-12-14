import React from 'react';
import { Lock, Shield, Wallet } from 'lucide-react';
import { getThemeMeta, THEMES } from '../lib/themes';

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
}) {
  const activeTheme = getThemeMeta(theme);
  const showAutoLockWarning = typeof idleSecondsLeft === 'number' && idleSecondsLeft <= 10;

  return (
    <header className="kd-header sticky top-0 z-30 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenAvatarModal}
            title="Ubah Profil & Avatar"
            aria-label="Ubah Profil & Avatar"
            className="pixel-badge kd-accent-btn flex h-10 w-10 items-center justify-center overflow-hidden p-0 transition hover:scale-105"
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={`Avatar @${username || 'user'}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <Wallet className="h-5 w-5 stroke-[2.5]" />
            )}
          </button>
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
          {/* 5 Inline Theme Swatch Pills */}
          <div
            role="group"
            aria-label="Pilih Tema"
            className="pixel-card-sm kd-surface flex items-center gap-1 p-1"
          >
            {THEMES.map((item) => {
              const isSelected = item.id === activeTheme.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTheme(item.id)}
                  title={item.name}
                  aria-label={`Tema ${item.name}`}
                  aria-pressed={isSelected}
                  className={`flex items-center gap-0.5 px-1.5 py-1 transition ${
                    isSelected
                      ? 'kd-accent-btn ring-1 ring-current'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  <span
                    className="h-3 w-3 border border-black/40 dark:border-white/30"
                    style={{ backgroundColor: item.swatches[1] || item.swatches[0] }}
                  />
                </button>
              );
            })}
          </div>

          {username && (
            <button
              type="button"
              onClick={onOpenAvatarModal}
              className="pixel-badge kd-surface-alt inline-flex items-center px-2.5 py-1.5 font-mono text-xs font-bold transition hover:opacity-85"
              title="Ubah Profil & Avatar"
            >
              @{username}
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
