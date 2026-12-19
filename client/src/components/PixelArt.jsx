import React from 'react';

export function PixelCoinSvg({ className = 'h-20 w-20' }) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {/* Outer dark outline */}
      <rect x="5" y="1" width="6" height="1" fill="#111827" />
      <rect x="3" y="2" width="2" height="1" fill="#111827" />
      <rect x="11" y="2" width="2" height="1" fill="#111827" />
      <rect x="2" y="3" width="1" height="2" fill="#111827" />
      <rect x="13" y="3" width="1" height="2" fill="#111827" />
      <rect x="1" y="5" width="1" height="6" fill="#111827" />
      <rect x="14" y="5" width="1" height="6" fill="#111827" />
      <rect x="2" y="11" width="1" height="2" fill="#111827" />
      <rect x="13" y="11" width="1" height="2" fill="#111827" />
      <rect x="3" y="13" width="2" height="1" fill="#111827" />
      <rect x="11" y="13" width="2" height="1" fill="#111827" />
      <rect x="5" y="14" width="6" height="1" fill="#111827" />

      {/* Coin base gold */}
      <rect x="5" y="2" width="6" height="12" fill="#FACC15" />
      <rect x="3" y="3" width="10" height="10" fill="#FACC15" />
      <rect x="2" y="5" width="12" height="6" fill="#FACC15" />

      {/* Shaded rim (right & bottom) */}
      <rect x="12" y="5" width="2" height="6" fill="#D97706" />
      <rect x="11" y="11" width="2" height="2" fill="#D97706" />
      <rect x="5" y="13" width="6" height="1" fill="#D97706" />

      {/* Bright highlight (top-left) */}
      <rect x="5" y="2" width="5" height="1" fill="#FEF08A" />
      <rect x="3" y="3" width="2" height="2" fill="#FEF08A" />
      <rect x="2" y="5" width="1" height="5" fill="#FEF08A" />

      {/* Inner ring */}
      <rect x="5" y="4" width="6" height="1" fill="#B45309" />
      <rect x="4" y="5" width="1" height="6" fill="#B45309" />
      <rect x="11" y="5" width="1" height="6" fill="#B45309" />
      <rect x="5" y="11" width="6" height="1" fill="#B45309" />

      {/* Center vertical coin emblem */}
      <rect x="7" y="5" width="2" height="6" fill="#FEF9C3" />
      <rect x="8" y="6" width="1" height="5" fill="#D97706" />
    </svg>
  );
}

export function PixelHeartSvg({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 12 11"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      <rect x="2" y="0" width="3" height="1" fill="#111827" />
      <rect x="7" y="0" width="3" height="1" fill="#111827" />
      <rect x="1" y="1" width="1" height="1" fill="#111827" />
      <rect x="5" y="1" width="2" height="1" fill="#111827" />
      <rect x="10" y="1" width="1" height="1" fill="#111827" />
      <rect x="0" y="2" width="1" height="3" fill="#111827" />
      <rect x="11" y="2" width="1" height="3" fill="#111827" />
      <rect x="1" y="5" width="1" height="2" fill="#111827" />
      <rect x="10" y="5" width="1" height="2" fill="#111827" />
      <rect x="2" y="7" width="2" height="1" fill="#111827" />
      <rect x="8" y="7" width="2" height="1" fill="#111827" />
      <rect x="4" y="8" width="1" height="1" fill="#111827" />
      <rect x="7" y="8" width="1" height="1" fill="#111827" />
      <rect x="5" y="9" width="2" height="1" fill="#111827" />

      <rect x="2" y="1" width="3" height="1" fill="#F43F5E" />
      <rect x="7" y="1" width="3" height="1" fill="#F43F5E" />
      <rect x="1" y="2" width="10" height="3" fill="#F43F5E" />
      <rect x="2" y="5" width="8" height="2" fill="#F43F5E" />
      <rect x="4" y="7" width="4" height="1" fill="#F43F5E" />
      <rect x="5" y="8" width="2" height="1" fill="#F43F5E" />

      {/* Highlight pixel */}
      <rect x="2" y="2" width="2" height="1" fill="#FECDD3" />
      <rect x="2" y="3" width="1" height="1" fill="#FECDD3" />
    </svg>
  );
}

export function PixelGemUpSvg({ className = 'h-10 w-10' }) {
  return (
    <svg viewBox="0 0 14 14" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="5" y="1" width="4" height="1" fill="#111827" />
      <rect x="3" y="2" width="2" height="1" fill="#111827" />
      <rect x="9" y="2" width="2" height="1" fill="#111827" />
      <rect x="1" y="3" width="2" height="2" fill="#111827" />
      <rect x="11" y="3" width="2" height="2" fill="#111827" />
      <rect x="2" y="5" width="3" height="1" fill="#111827" />
      <rect x="9" y="5" width="3" height="1" fill="#111827" />
      <rect x="4" y="6" width="1" height="6" fill="#111827" />
      <rect x="9" y="6" width="1" height="6" fill="#111827" />
      <rect x="5" y="12" width="4" height="1" fill="#111827" />

      <rect x="5" y="2" width="4" height="10" fill="#10B981" />
      <rect x="3" y="3" width="8" height="2" fill="#10B981" />
      <rect x="5" y="2" width="2" height="9" fill="#A7F3D0" />
      <rect x="3" y="3" width="2" height="1" fill="#A7F3D0" />
    </svg>
  );
}

export function PixelFlameSvg({ className = 'h-10 w-10' }) {
  return (
    <svg viewBox="0 0 14 14" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="6" y="1" width="2" height="1" fill="#111827" />
      <rect x="5" y="2" width="1" height="2" fill="#111827" />
      <rect x="8" y="2" width="1" height="2" fill="#111827" />
      <rect x="3" y="4" width="2" height="2" fill="#111827" />
      <rect x="9" y="4" width="2" height="2" fill="#111827" />
      <rect x="2" y="6" width="1" height="4" fill="#111827" />
      <rect x="11" y="6" width="1" height="4" fill="#111827" />
      <rect x="3" y="10" width="2" height="2" fill="#111827" />
      <rect x="9" y="10" width="2" height="2" fill="#111827" />
      <rect x="5" y="12" width="4" height="1" fill="#111827" />

      <rect x="6" y="2" width="2" height="10" fill="#FB7185" />
      <rect x="5" y="4" width="4" height="8" fill="#F43F5E" />
      <rect x="3" y="6" width="8" height="4" fill="#F43F5E" />
      <rect x="5" y="7" width="4" height="4" fill="#FACC15" />
      <rect x="6" y="8" width="2" height="3" fill="#FEF08A" />
    </svg>
  );
}

export function PixelCrystalSvg({ className = 'h-10 w-10' }) {
  return (
    <svg viewBox="0 0 14 14" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="6" y="1" width="2" height="1" fill="#111827" />
      <rect x="4" y="2" width="2" height="2" fill="#111827" />
      <rect x="8" y="2" width="2" height="2" fill="#111827" />
      <rect x="2" y="4" width="2" height="6" fill="#111827" />
      <rect x="10" y="4" width="2" height="6" fill="#111827" />
      <rect x="4" y="10" width="2" height="2" fill="#111827" />
      <rect x="8" y="10" width="2" height="2" fill="#111827" />
      <rect x="6" y="12" width="2" height="1" fill="#111827" />

      <rect x="6" y="2" width="2" height="10" fill="#A855F7" />
      <rect x="4" y="4" width="6" height="6" fill="#8B5CF6" />
      <rect x="5" y="3" width="2" height="7" fill="#DDD6FE" />
      <rect x="4" y="5" width="1" height="3" fill="#EDE9FE" />
    </svg>
  );
}

export function PixelTreasureChestSvg({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 14 12" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="1" y="1" width="12" height="10" fill="#111827" />
      <rect x="2" y="2" width="10" height="3" fill="#D97706" />
      <rect x="2" y="5" width="10" height="1" fill="#111827" />
      <rect x="2" y="6" width="10" height="4" fill="#B45309" />
      <rect x="3" y="2" width="1" height="8" fill="#FBBF24" />
      <rect x="10" y="2" width="1" height="8" fill="#FBBF24" />
      <rect x="6" y="4" width="2" height="3" fill="#FEF08A" />
      <rect x="6" y="5" width="2" height="1" fill="#111827" />
    </svg>
  );
}

export function PixelBankCardSvg({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 14 11" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="1" y="1" width="12" height="9" fill="#111827" />
      <rect x="2" y="2" width="10" height="7" fill="#38BDF8" />
      <rect x="2" y="4" width="10" height="2" fill="#0F172A" />
      <rect x="3" y="7" width="3" height="1" fill="#FEF08A" />
      <rect x="8" y="7" width="3" height="1" fill="#E0F2FE" />
    </svg>
  );
}

export function PixelBoltPhoneSvg({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 12 14" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="2" y="1" width="8" height="12" fill="#111827" />
      <rect x="3" y="2" width="6" height="10" fill="#E879F9" />
      <rect x="4" y="3" width="4" height="6" fill="#FDF4FF" />
      <rect x="6" y="4" width="2" height="2" fill="#FACC15" />
      <rect x="5" y="6" width="2" height="2" fill="#F59E0B" />
      <rect x="5" y="10" width="2" height="1" fill="#111827" />
    </svg>
  );
}

export function GothicCrestSvg({ className = 'h-8 w-8' }) {
  return (
    <svg viewBox="0 0 32 32" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <path
        fill="#4A3D44"
        d="M14 1h4v4h4v4h4v19H6V9h4V5h4z"
      />
      <path fill="#EAE4E6" d="M15 4h2v4h4v3h3v14H8V11h3V8h4z" />
      <path fill="#8E8287" d="M4 28h24v2H4zM13 1h6v2h-6zM5 13h3v2H5zM24 13h3v2h-3z" />
      <path fill="#4A3D44" d="M14 15h4v11h-4zM10 15h2v4h-2zM20 15h2v4h-2z" />
    </svg>
  );
}

export function GothicPixelSkullSvg({ className = 'h-10 w-10' }) {
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <path fill="#4A3D44" d="M5 1h6v1h2v2h1v5h-1v2h-2v3H9v-2H7v2H5v-3H3v-2H2V4h1V2h2z" />
      <path fill="#D8CFD2" d="M5 2h6v1h2v6h-1v2h-2v2H9v-2H7v2H6v-2H4V9H3V4h1V3h1z" />
      <path fill="#0B090A" d="M4 5h3v3H4zM9 5h3v3H9zM6 9h4v1H6zM5 12h2v2H5zM9 12h2v2H9z" />
      <path fill="#8E8287" d="M5 3h2v1H5zM4 4h1v1H4zM10 3h1v1h-1z" />
    </svg>
  );
}

export function GothicTrendArrowSvg({ className = 'h-10 w-10' }) {
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <path fill="#4A3D44" d="M2 11h3V8h3V5h3V2h4v4h-2V4h-1v3h-3v3H6v3H2z" />
      <path fill="#7FA38D" d="M2 10h3V7h3V4h3V1h4v4h-2V3h-1v3H9v3H6v3H2z" />
      <path fill="#B7C7BA" d="M3 10h2V8h2v1H5v3H3zM9 5h2v1H9z" />
    </svg>
  );
}

export function GothicPixelFlameSvg({ className = 'h-10 w-10' }) {
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <path fill="#4A3D44" d="M7 1h2v3h2v2h2v3h1v3h-2v2H4v-2H2v-3h1V7h2V5h2z" />
      <path fill="#D8CFD2" d="M7 2h2v3h2v2h2v5h-2v2H5v-2H3v-3h2V7h2z" />
      <path fill="#8E8287" d="M8 5h1v3h2v2h1v2h-2v1H6v-2H5v-2h2V7h1z" />
      <path fill="#EFEAEB" d="M8 9h2v3H8v1H7v-2h1z" />
    </svg>
  );
}
