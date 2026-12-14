import { useEffect, useRef } from 'react';

const CLICKABLE_SELECTOR =
  'button, [role="button"], a, input[type="submit"], input[type="button"], label[for], .cursor-pointer';

export default function CustomCursor() {
  const cursorRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const isTouchOrCoarse =
      window.matchMedia?.('(pointer: coarse)')?.matches ||
      'ontouchstart' in window;
    if (isTouchOrCoarse) return undefined;

    const el = cursorRef.current;
    if (!el) return undefined;

    let x = -100;
    let y = -100;
    let scale = 1;
    let visible = false;
    let rafId = 0;

    const render = () => {
      rafId = 0;
      el.style.opacity = visible ? '1' : '0';
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${scale})`;
    };

    const scheduleRender = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    const onMouseMove = (e) => {
      x = e.clientX;
      y = e.clientY;
      visible = true;
      const target = e.target instanceof Element ? e.target.closest(CLICKABLE_SELECTOR) : null;
      scale = target ? 0.6 : 1;
      scheduleRender();
    };

    const onMouseLeave = () => {
      visible = false;
      scale = 1;
      scheduleRender();
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[9999] h-5 w-5 border-2 opacity-0 transition-[transform,opacity] duration-150 ease-out"
      style={{
        borderColor: 'var(--kd-accent, var(--kd-border))',
        backgroundColor: 'color-mix(in srgb, var(--kd-accent, var(--kd-border)) 22%, transparent)',
        borderRadius: 'var(--kd-radius-btn, 0px)',
      }}
    />
  );
}
