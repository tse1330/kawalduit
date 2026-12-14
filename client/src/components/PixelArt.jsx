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

export function PixelCloudSvg({ className = 'h-12 w-24' }) {
  return (
    <svg viewBox="0 0 24 12" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="6" y="2" width="6" height="2" fill="#FFFFFF" />
      <rect x="4" y="4" width="12" height="2" fill="#FFFFFF" />
      <rect x="14" y="3" width="4" height="2" fill="#FFFFFF" />
      <rect x="2" y="6" width="20" height="4" fill="#FFFFFF" />
      <rect x="2" y="9" width="20" height="1" fill="#CBD5E1" />
    </svg>
  );
}

export function PixelStarSvg({ className = 'h-6 w-6' }) {
  return (
    <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="4" y="0" width="1" height="9" fill="#FACC15" />
      <rect x="0" y="4" width="9" height="1" fill="#FACC15" />
      <rect x="2" y="2" width="5" height="5" fill="#FEF08A" />
      <rect x="4" y="4" width="1" height="1" fill="#FFFFFF" />
    </svg>
  );
}
