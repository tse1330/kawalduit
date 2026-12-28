import React, { useRef } from 'react';
import { Eye, EyeOff, Lock, Shield, Wallet } from 'lucide-react';
import { GothicCrestSvg } from './PixelArt';
import SyncStatusIndicator from './SyncStatusIndicator';
import { isRetroTheme } from '../lib/themes';

const TRIPLE_TAP_WINDOW_MS = 600;
const LONG_PRESS_MS = 1000;

export default function Header({
  onLock,
  onToggleTheme,
  theme,
  hideBalance,
  onToggleHideBalance,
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
  const isRetro = isRetroTheme(theme);
  const showAutoLockWarning = typeof idleSecondsLeft === 'number' && idleSecondsLeft <= 10;

  // Secret gesture refs: triple-tap or 1s long-press on KAWALDUIT toggles aura <-> 8bit
  const tapTimesRef = useRef([]);
  const longPressTimerRef = useRef(null);
  const longPressTriggeredRef = useRef(false);

  function cancelLongPress() {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  function handleBrandPointerDown() {
    longPressTriggeredRef.current = false;
    cancelLongPress();
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      tapTimesRef.current = [];
      onToggleTheme?.();
    }, LONG_PRESS_MS);
  }

  function handleBrandPointerUp() {
    cancelLongPress();
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    const now = Date.now();
    const recent = tapTimesRef.current.filter((t) => now - t < TRIPLE_TAP_WINDOW_MS);
    recent.push(now);
    if (recent.length >= 3) {
      tapTimesRef.current = [];
      onToggleTheme?.();
    } else {
      tapTimesRef.current = recent;
    }
  }

  return (
    <header className="kd-header sticky top-0 z-30">
      <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-3 sm:px-6">
        {/* Left: Avatar + @username */}
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenAvatarModal}
            title="Profil & Pengaturan"
            aria-label="Buka profil dan pengaturan tema"
            className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden p-0 transition hover:opacity-85 ${
              isRetro
                ? 'pixel-badge kd-gothic-icon-frame kd-surface h-10 w-10'
                : 'rounded-full border border-white/15 bg-white/10 text-slate-100'
            }`}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={`Avatar @${username || 'user'}`}
                className="h-full w-full object-cover"
              />
            ) : isRetro ? (
              <GothicCrestSvg className="h-8 w-8" />
            ) : (
              <Wallet className="h-4 w-4 stroke-[2]" />
            )}
          </button>

          {username && (
            <div className="flex min-w-0 items-center gap-1">
              <button
                type="button"
                onClick={onEditUsername}
                title="Ubah username"
                aria-label={`Ubah username ${username}`}
                className={`truncate text-xs font-semibold transition hover:opacity-100 ${
                  isRetro ? 'font-mono opacity-80' : 'text-slate-300'
                }`}
              >
                @{username}
              </button>
              {isOwner && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  title="Panel Admin Owner"
                  aria-label="Buka panel admin"
                  className="inline-flex shrink-0 items-center p-0.5 text-emerald-400 opacity-85 transition hover:opacity-100"
                >
                  <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Center: KAWALDUIT logo with secret triple-tap / long-press theme toggle */}
        <button
          type="button"
          onPointerDown={handleBrandPointerDown}
          onPointerUp={handleBrandPointerUp}
          onPointerLeave={cancelLongPress}
          onPointerCancel={cancelLongPress}
          onContextMenu={(e) => e.preventDefault()}
          aria-label="KAWALDUIT"
          title="KAWALDUIT"
          className={`kd-heading-accent select-none touch-manipulation whitespace-nowrap bg-transparent px-1 py-1 focus:outline-none ${
            isRetro
              ? 'font-pixel text-[11px] tracking-tight sm:text-sm'
              : 'text-sm font-extrabold tracking-[0.18em] text-slate-50 sm:text-[15px]'
          }`}
        >
          KAWALDUIT
        </button>

        {/* Right: Sync + Censor Eye Toggle + Lock */}
        <div className="flex items-center justify-end gap-1.5 sm:gap-2">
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
            onClick={onToggleHideBalance}
            aria-label={hideBalance ? 'Tampilkan nominal saldo' : 'Sembunyikan nominal saldo'}
            title={hideBalance ? 'Tampilkan Saldo' : 'Sensor Saldo'}
            className={`inline-flex h-9 w-9 items-center justify-center transition ${
              isRetro
                ? 'pixel-btn-sm kd-surface-alt'
                : 'rounded-full border border-white/10 bg-white/[0.06] text-slate-200 hover:bg-white/[0.12]'
            }`}
          >
            {hideBalance ? (
              <EyeOff className="h-4 w-4 stroke-[2]" />
            ) : (
              <Eye className="h-4 w-4 stroke-[2]" />
            )}
          </button>

          <button
            type="button"
            onClick={onLock}
            title={
              showAutoLockWarning
                ? `Layar terkunci otomatis dalam ${idleSecondsLeft} detik`
                : 'Kunci'
            }
            aria-label={showAutoLockWarning ? `Kunci (${idleSecondsLeft}s)` : 'Kunci'}
            className={`kd-lock-btn inline-flex h-9 items-center justify-center gap-1 px-2.5 text-xs font-semibold transition ${
              isRetro ? 'pixel-btn-sm' : 'rounded-full border'
            } ${showAutoLockWarning ? 'animate-pulse bg-rose-600 text-white' : ''}`}
          >
            <Lock className="h-3.5 w-3.5 stroke-[2.2]" />
            {showAutoLockWarning && <span className="text-[10px]">{idleSecondsLeft}s</span>}
          </button>
        </div>
      </div>
    </header>
  );
}
