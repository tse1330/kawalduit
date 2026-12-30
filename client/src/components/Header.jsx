import React, { memo, useEffect, useRef, useState } from 'react';
import { Lock, LockOpen, Wallet } from 'lucide-react';
import { GothicCrestSvg } from './PixelArt';
import SyncStatusIndicator from './SyncStatusIndicator';
import { isRetroTheme } from '../lib/themes';

const TRIPLE_TAP_WINDOW_MS = 600;
const LONG_PRESS_MS = 1000;

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function Header({
  onLock,
  onToggleTheme,
  theme,
  idleSecondsLeft,
  username,
  displayName,
  avatarUrl,
  onOpenAvatarModal,
  onPrefetchAvatarModal,
  pinEnabled = true,
  onOpenPinSecurity,
  isOffline,
  isSyncing,
  pendingCount,
  syncingCount,
  onSync,
}) {
  const isRetro = isRetroTheme(theme);
  const showAutoLockWarning =
    pinEnabled && typeof idleSecondsLeft === 'number' && idleSecondsLeft <= 10;

  const fullIdentity = (displayName || '').trim() || username || '';
  const firstIdentity = fullIdentity ? fullIdentity.split(/\s+/)[0] : '';
  const initials = getInitials(fullIdentity);

  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [avatarUrl]);

  const showAvatarImage = Boolean(avatarUrl) && !avatarFailed;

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

  const handleLockButtonClick = pinEnabled ? onLock : onOpenPinSecurity || onLock;
  const lockButtonTitle = !pinEnabled
    ? 'PIN belum aktif — ketuk untuk atur keamanan'
    : showAutoLockWarning
      ? `Layar terkunci otomatis dalam ${idleSecondsLeft} detik`
      : 'Kunci sesi';

  return (
    <header className="kd-header sticky top-0 z-30">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-[clamp(14px,4vw,24px)] sm:gap-3 lg:px-10">
        <div className="flex min-w-0 items-center">
          <button
            type="button"
            onClick={onOpenAvatarModal}
            onPointerDown={onPrefetchAvatarModal}
            onTouchStart={onPrefetchAvatarModal}
            title={fullIdentity ? `Profil & Pengaturan (${fullIdentity})` : 'Profil & Pengaturan'}
            aria-label={fullIdentity ? `Buka pengaturan profil ${fullIdentity}` : 'Buka pengaturan profil'}
            className="flex min-w-0 max-w-full cursor-pointer items-center gap-1.5 rounded-full pr-1 text-left transition hover:opacity-85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current sm:gap-2"
          >
            <span
              className={`kd-header-avatar flex h-[clamp(30px,8vw,38px)] w-[clamp(30px,8vw,38px)] shrink-0 items-center justify-center overflow-hidden text-[11px] font-bold tracking-wide ${
                isRetro
                  ? 'pixel-badge kd-gothic-icon-frame kd-surface'
                  : 'rounded-full'
              }`}
            >
              {showAvatarImage ? (
                <img
                  src={avatarUrl}
                  alt={`Avatar ${fullIdentity || 'user'}`}
                  onError={() => setAvatarFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : initials ? (
                <span aria-hidden="true">{initials}</span>
              ) : isRetro ? (
                <GothicCrestSvg className="h-[72%] w-[72%]" />
              ) : (
                <Wallet className="h-4 w-4 stroke-[2]" />
              )}
            </span>

            {fullIdentity && (
              <span
                className={`kd-header-name min-w-0 max-w-[clamp(56px,22vw,150px)] truncate text-xs font-semibold ${
                  isRetro ? 'font-mono' : ''
                }`}
              >
                <span className="sm:hidden">{firstIdentity}</span>
                <span className="hidden sm:inline">{fullIdentity}</span>
              </span>
            )}
          </button>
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
              ? 'font-pixel text-[clamp(10px,3vw,14px)] tracking-tight'
              : 'text-[clamp(13px,3.8vw,17px)] font-extrabold tracking-[clamp(0.12em,0.4vw,0.22em)]'
          }`}
        >
          KAWALDUIT
        </button>

        <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2">
          <SyncStatusIndicator
            isOffline={isOffline}
            isSyncing={isSyncing}
            pendingCount={pendingCount}
            syncingCount={syncingCount}
            onSync={onSync}
          />

          <button
            type="button"
            onClick={handleLockButtonClick}
            title={lockButtonTitle}
            aria-label={
              !pinEnabled
                ? 'Atur PIN keamanan'
                : showAutoLockWarning
                  ? `Kunci (${idleSecondsLeft}s)`
                  : 'Kunci sesi'
            }
            className={`kd-lock-btn inline-flex h-[clamp(32px,8.5vw,38px)] min-w-[clamp(32px,8.5vw,38px)] shrink-0 items-center justify-center gap-1 px-2 text-xs font-semibold transition ${
              pinEnabled ? 'kd-lock-btn--active' : 'kd-lock-btn--inactive'
            } ${isRetro ? 'pixel-btn-sm' : 'rounded-full border'} ${
              showAutoLockWarning ? 'animate-pulse bg-rose-600 text-white' : ''
            }`}
          >
            {pinEnabled ? (
              <LockOpen className="h-3.5 w-3.5 stroke-[2.2]" />
            ) : (
              <Lock className="h-3.5 w-3.5 stroke-[2]" />
            )}
            {showAutoLockWarning && <span className="text-[10px]">{idleSecondsLeft}s</span>}
          </button>
        </div>
      </div>
    </header>
  );
}

export default memo(Header);
