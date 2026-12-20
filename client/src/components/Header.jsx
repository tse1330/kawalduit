import React from 'react';
import { Lock, Shield, Wallet } from 'lucide-react';
import { GothicCrestSvg } from './PixelArt';
import SyncStatusIndicator from './SyncStatusIndicator';

export default function Header({
  onLock,
  theme,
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
  const isBlackGothic = theme === 'black-gothic';
  const showAutoLockWarning = typeof idleSecondsLeft === 'number' && idleSecondsLeft <= 10;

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
              isBlackGothic ? 'kd-gothic-icon-frame kd-surface' : 'kd-accent-btn'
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
          <div className="flex flex-col leading-tight">
            <h1 className="kd-heading-accent font-pixel text-xs tracking-tight sm:text-sm">
              KAWALDUIT
            </h1>
            {username && (
              <div className="flex items-center gap-1 font-mono text-[11px] opacity-75">
                <button
                  type="button"
                  onClick={onEditUsername}
                  title="Ubah username"
                  aria-label={`Ubah username ${username}`}
                  className="inline-flex items-center gap-1 transition hover:opacity-100"
                >
                  <span>@{username}</span>
                  <span aria-hidden="true" className="text-[10px]">✎</span>
                </button>
                {isOwner && (
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    title="Panel Admin Owner"
                    aria-label="Buka panel admin"
                    className="ml-1 inline-flex items-center p-0.5 transition hover:opacity-100"
                  >
                    <Shield className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <SyncStatusIndicator
            theme={theme}
            isOffline={isOffline}
            isSyncing={isSyncing}
            pendingCount={pendingCount}
            syncingCount={syncingCount}
            onSync={onSync}
          />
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
