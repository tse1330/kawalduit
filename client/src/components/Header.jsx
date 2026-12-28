import React, { memo, useEffect, useRef } from 'react';
import { Lock, Moon, Settings, Sun, Wallet } from 'lucide-react';
import { GothicCrestSvg } from './PixelArt';
import SyncStatusIndicator from './SyncStatusIndicator';
import { isRetroTheme } from '../lib/themes';

const TRIPLE_TAP_WINDOW_MS = 600;
const LONG_PRESS_MS = 1000;

function Header({
  onLock,
  onToggleTheme,
  theme,
  auraMode = 'dark',
  onToggleAuraMode,
  idleSecondsLeft,
  username,
  displayName,
  avatarUrl,
  onOpenSettings,
  onOpenAvatarModal,
  onEditUsername,
  isOffline,
  isSyncing,
  pendingCount,
  syncingCount,
  onSync,
}) {
  const isRetro = isRetroTheme(theme);
  const isAuraLight = !isRetro && auraMode === 'light';
  const showAutoLockWarning = typeof idleSecondsLeft === 'number' && idleSecondsLeft <= 10;

  const fullIdentity = (displayName || '').trim() || username || '';
  const firstIdentity = fullIdentity ? fullIdentity.split(/\s+/)[0] : '';

  const tapTimesRef = useRef([]);
  const longPressTimerRef = useRef(null);
  const longPressTriggeredRef = useRef(false);

  function cancelLongPress() {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  useEffect(() => () => cancelLongPress(), []);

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
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenAvatarModal}
            title="Profil & Avatar"
            aria-label="Buka profil dan avatar"
            className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden p-0 transition hover:opacity-85 ${
              isRetro
                ? 'pixel-badge kd-gothic-icon-frame kd-surface h-10 w-10'
                : 'rounded-full border border-white/15 bg-white/10 text-slate-100'
            }`}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={`Avatar ${fullIdentity || 'user'}`}
                className="h-full w-full object-cover"
              />
            ) : isRetro ? (
              <GothicCrestSvg className="h-8 w-8" />
            ) : (
              <Wallet className="h-4 w-4 stroke-[2]" />
            )}
          </button>

          {fullIdentity && (
            <button
              type="button"
              onClick={onEditUsername}
              title={`Ubah akun (${fullIdentity})`}
              aria-label={`Ubah akun ${fullIdentity}`}
              className={`min-w-0 max-w-[92px] truncate text-left text-xs font-semibold transition hover:opacity-100 sm:max-w-[200px] ${
                isRetro ? 'font-mono opacity-85' : 'text-slate-200'
              }`}
            >
              <span className="sm:hidden">{firstIdentity}</span>
              <span className="hidden sm:inline">{fullIdentity}</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onPointerDown={handleBrandPointerDown}
          onPointerUp={handleBrandPointerUp}
          onPointerLeave={cancelLongPress}
          onPointerCancel={cancelLongPress}
          onContextMenu={(e) => e.preventDefault()}
          aria-label="KAWALDUIT"
          title="KAWALDUIT"
          className={`kd-heading-accent shrink-0 select-none touch-manipulation whitespace-nowrap bg-transparent px-1 py-1 focus:outline-none ${
            isRetro
              ? 'font-pixel text-[11px] tracking-tight sm:text-sm'
              : 'text-sm font-extrabold tracking-[0.16em] text-slate-50 sm:text-[15px] sm:tracking-[0.18em]'
          }`}
        >
          KAWALDUIT
        </button>

        <div className="flex shrink-0 items-center justify-end gap-1 sm:gap-1.5">
          <SyncStatusIndicator
            theme={theme}
            isOffline={isOffline}
            isSyncing={isSyncing}
            pendingCount={pendingCount}
            syncingCount={syncingCount}
            onSync={onSync}
          />

          {!isRetro && (
            <button
              type="button"
              onClick={onToggleAuraMode}
              aria-label={isAuraLight ? 'Aktifkan mode gelap Aura' : 'Aktifkan mode terang Aura'}
              title={isAuraLight ? 'Mode Gelap' : 'Mode Terang'}
              className="kd-theme-toggle-btn inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-slate-200 transition hover:bg-white/[0.12]"
            >
              <span className="kd-theme-toggle-icon" data-mode={auraMode}>
                {isAuraLight ? (
                  <Sun className="h-4 w-4 stroke-[2]" />
                ) : (
                  <Moon className="h-4 w-4 stroke-[2]" />
                )}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Pengaturan"
            title="Pengaturan"
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center transition ${
              isRetro
                ? 'pixel-btn-sm kd-surface-alt'
                : 'rounded-full border border-white/10 bg-white/[0.06] text-slate-200 hover:bg-white/[0.12]'
            }`}
          >
            <Settings className="h-4 w-4 stroke-[2]" />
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
            className={`kd-lock-btn inline-flex h-9 shrink-0 items-center justify-center gap-1 px-2.5 text-xs font-semibold transition ${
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

export default memo(Header);
