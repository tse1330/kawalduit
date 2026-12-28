import React, { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import clientPkg from '../../package.json';

const SPINNER_DOTS = [0, 1, 2, 3, 4];
const APP_VERSION_LABEL = `v${String(clientPkg?.version || '1.0.5').replace(/^v/i, '')}`;

export default function LaunchSplash({ exiting = false, onExited, isLight }) {
  const [hidden, setHidden] = useState(false);
  const resolvedIsLight =
    typeof isLight === 'boolean'
      ? isLight
      : typeof document !== 'undefined' &&
        document.documentElement.getAttribute('data-theme') === 'aura' &&
        document.documentElement.getAttribute('data-aura-mode') === 'light';

  useEffect(() => {
    if (!exiting) return undefined;
    const timer = window.setTimeout(() => {
      setHidden(true);
      onExited?.();
    }, 450);
    return () => window.clearTimeout(timer);
  }, [exiting, onExited]);

  if (hidden) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat KawalDuit"
      className={`kd-launch-splash${resolvedIsLight ? ' kd-launch-splash--light' : ''}${exiting ? ' kd-launch-splash--exit' : ''}`}
    >
      <div className="kd-launch-splash-hero">
        <div className="kd-launch-logo-wrap">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 512 512"
            width="112"
            height="112"
            fill="none"
            className="kd-launch-logo"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="kdSplashShieldLeft" x1="110" y1="90" x2="256" y2="430" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#1A9E8E" />
                <stop offset="100%" stopColor="#0F766E" />
              </linearGradient>
              <linearGradient id="kdSplashShieldRight" x1="256" y1="90" x2="402" y2="430" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#28D18E" />
                <stop offset="100%" stopColor="#139A74" />
              </linearGradient>
              <linearGradient id="kdSplashRibbon" x1="165" y1="160" x2="365" y2="330" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#159684" />
                <stop offset="50%" stopColor="#22C58B" />
                <stop offset="100%" stopColor="#34D399" />
              </linearGradient>
            </defs>
            <path
              d="M256 84L118 124V244C118 336 177 402 256 432V396C195 370 150 315 150 244V149L256 118V84Z"
              fill="url(#kdSplashShieldLeft)"
            />
            <path
              d="M256 84L394 124V244C394 336 335 402 256 432V396C317 370 362 315 362 244V149L256 118V84Z"
              fill="url(#kdSplashShieldRight)"
            />
            <rect x="192" y="164" width="34" height="164" rx="6" fill="#138A7E" />
            <path
              d="M332 164H288L225 227C214 238 198 242 186 234C174 226 174 208 186 200C198 192 214 196 225 207L304 286C318 300 338 298 350 284L365 266"
              stroke="url(#kdSplashRibbon)"
              strokeWidth="32"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <h1 className="kd-launch-title">KAWALDUIT</h1>
        <p className="kd-launch-tagline">KAWAL SETIAP RUPIAH</p>

        <div className="kd-win-spinner" aria-hidden="true">
          {SPINNER_DOTS.map((index) => (
            <span
              key={index}
              className="kd-win-spinner-dot"
              style={{ animationDelay: `${index * 120}ms` }}
            />
          ))}
        </div>
      </div>

      <footer className="kd-launch-footer">
        <span className="kd-launch-security">
          <Lock size={12} strokeWidth={2.2} aria-hidden="true" />
          Secured by KawalDuit Vault
        </span>
        <span className="kd-launch-version">{APP_VERSION_LABEL}</span>
      </footer>
    </div>
  );
}
