import { useCallback, useEffect, useRef } from 'react';

const DISMISS_DISTANCE_PX = 96;
const DISMISS_VELOCITY_PX_MS = 0.55;
const DIRECTION_LOCK_PX = 6;
const MAX_DRAG_PX = 420;
const DISMISS_DURATION_MS = 180;

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function isHorizontalScrollArea(target) {
  return Boolean(target?.closest?.('.kd-preset-scroll, .kd-wallet-scroll, input[type="range"]'));
}

export default function useSwipeDismiss(onClose, enabled = true) {
  const sheetRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const dismissTimerRef = useRef(null);
  const rafIdRef = useRef(null);
  const isClosingRef = useRef(false);
  const isMountedRef = useRef(true);
  const gestureRef = useRef({
    active: false,
    dragging: false,
    fromHandle: false,
    startX: 0,
    startY: 0,
    lastY: 0,
    lastTime: 0,
    velocityY: 0,
    offsetY: 0,
  });

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const cancelPending = useCallback(() => {
    if (dismissTimerRef.current) {
      window.clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  const applyTransform = useCallback((offsetY, transition = 'none') => {
    const el = sheetRef.current;
    if (!el) return;
    el.style.transition = transition;
    if (offsetY <= 0 && transition === 'none') {
      el.style.transform = '';
      el.style.opacity = '';
      return;
    }
    el.style.transform = `translate3d(0, ${offsetY}px, 0)`;
    el.style.opacity = String(Math.max(0.4, 1 - offsetY / 380));
  }, []);

  const clearInlineStyle = useCallback(() => {
    const el = sheetRef.current;
    if (!el) return;
    el.style.animation = '';
    el.style.transition = '';
    el.style.transform = '';
    el.style.opacity = '';
  }, []);

  const resetGesture = useCallback(() => {
    const g = gestureRef.current;
    g.active = false;
    g.dragging = false;
    g.fromHandle = false;
    g.offsetY = 0;
    g.velocityY = 0;
  }, []);

  useEffect(() => {
    if (!enabled) {
      isClosingRef.current = false;
      cancelPending();
      resetGesture();
      clearInlineStyle();
    }
    return () => {
      isClosingRef.current = false;
      cancelPending();
      resetGesture();
      clearInlineStyle();
    };
  }, [enabled, cancelPending, resetGesture, clearInlineStyle]);

  const startTouch = useCallback(
    (e, fromHandle) => {
      if (!enabled || e.touches.length !== 1 || isClosingRef.current || dismissTimerRef.current) {
        return;
      }
      if (!fromHandle) {
        if (isHorizontalScrollArea(e.target)) return;
        const el = sheetRef.current;
        if (el && el.scrollTop > 0) return;
      }
      const touch = e.touches[0];
      const now = performance.now();
      gestureRef.current = {
        active: true,
        dragging: fromHandle,
        fromHandle,
        startX: touch.clientX,
        startY: touch.clientY,
        lastY: touch.clientY,
        lastTime: now,
        velocityY: 0,
        offsetY: 0,
      };
    },
    [enabled]
  );

  useEffect(() => {
    if (!enabled) return undefined;

    const el = sheetRef.current;
    if (!el) return undefined;

    function onTouchMove(e) {
      const g = gestureRef.current;
      if (!g.active || e.touches.length !== 1) return;

      const touch = e.touches[0];
      const deltaX = touch.clientX - g.startX;
      const deltaY = touch.clientY - g.startY;

      if (!g.dragging) {
        if (Math.abs(deltaX) > DIRECTION_LOCK_PX && Math.abs(deltaX) > Math.abs(deltaY)) {
          g.active = false;
          return;
        }
        if (deltaY > DIRECTION_LOCK_PX && (g.fromHandle || el.scrollTop <= 0)) {
          g.dragging = true;
          g.startY = touch.clientY;
          g.lastY = touch.clientY;
          g.lastTime = performance.now();
          el.style.animation = 'none';
        } else if (deltaY < -DIRECTION_LOCK_PX) {
          g.active = false;
          return;
        } else {
          return;
        }
      }

      if (e.cancelable) e.preventDefault();

      const now = performance.now();
      const dt = Math.max(1, now - g.lastTime);
      const instantVelocity = (touch.clientY - g.lastY) / dt;
      g.velocityY = g.velocityY * 0.45 + instantVelocity * 0.55;
      g.lastY = touch.clientY;
      g.lastTime = now;

      const nextOffset = Math.max(0, Math.min(MAX_DRAG_PX, touch.clientY - g.startY));
      g.offsetY = nextOffset;
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
      }
      rafIdRef.current = window.requestAnimationFrame(() => {
        rafIdRef.current = null;
        if (!isMountedRef.current || isClosingRef.current) return;
        applyTransform(g.offsetY, 'none');
      });
    }

    function finishTouch() {
      const g = gestureRef.current;
      if (!g.active || isClosingRef.current) return;

      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }

      const shouldDismiss =
        g.dragging &&
        (g.offsetY >= DISMISS_DISTANCE_PX ||
          (g.offsetY > 28 && g.velocityY >= DISMISS_VELOCITY_PX_MS));
      const hadOffset = g.dragging && g.offsetY > 0;
      resetGesture();

      if (!hadOffset) return;

      if (shouldDismiss) {
        isClosingRef.current = true;
        if (prefersReducedMotion()) {
          clearInlineStyle();
          if (isMountedRef.current) onCloseRef.current?.();
          return;
        }
        const exitHeight = Math.max(el.offsetHeight || 420, window.innerHeight * 0.55);
        el.style.animation = 'none';
        el.style.transition = `transform ${DISMISS_DURATION_MS}ms cubic-bezier(0.32, 0, 0.67, 0), opacity ${DISMISS_DURATION_MS}ms ease-out`;
        el.style.transform = `translate3d(0, ${exitHeight}px, 0)`;
        el.style.opacity = '0';
        dismissTimerRef.current = window.setTimeout(() => {
          dismissTimerRef.current = null;
          isClosingRef.current = false;
          clearInlineStyle();
          if (isMountedRef.current) onCloseRef.current?.();
        }, DISMISS_DURATION_MS);
      } else {
        el.style.animation = 'none';
        el.style.transition = 'transform 190ms cubic-bezier(0.22, 1, 0.36, 1), opacity 190ms ease-out';
        el.style.transform = 'translate3d(0, 0, 0)';
        el.style.opacity = '1';
        dismissTimerRef.current = window.setTimeout(() => {
          dismissTimerRef.current = null;
          clearInlineStyle();
        }, 200);
      }
    }

    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', finishTouch, { passive: true });
    el.addEventListener('touchcancel', finishTouch, { passive: true });

    return () => {
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', finishTouch);
      el.removeEventListener('touchcancel', finishTouch);
    };
  }, [enabled, applyTransform, clearInlineStyle, resetGesture]);

  const handleProps = {
    onTouchStart: useCallback((e) => startTouch(e, true), [startTouch]),
  };

  const sheetProps = {
    onTouchStart: useCallback((e) => startTouch(e, false), [startTouch]),
  };

  return { sheetRef, handleProps, sheetProps };
}
