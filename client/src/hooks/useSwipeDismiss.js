import { useCallback, useEffect, useRef, useState } from 'react';

const DISMISS_THRESHOLD_PX = 88;
const MAX_DRAG_PX = 260;

export default function useSwipeDismiss(onClose, enabled = true) {
  const startYRef = useRef(null);
  const currentYRef = useRef(0);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);

  const reset = useCallback(() => {
    startYRef.current = null;
    currentYRef.current = 0;
    setDragY(0);
    setDragging(false);
  }, []);

  useEffect(() => {
    if (!enabled) reset();
  }, [enabled, reset]);

  const onTouchStart = useCallback(
    (e) => {
      if (!enabled || e.touches.length !== 1) return;
      startYRef.current = e.touches[0].clientY;
      currentYRef.current = 0;
      setDragging(true);
    },
    [enabled]
  );

  const onTouchMove = useCallback(
    (e) => {
      if (!enabled || startYRef.current === null || e.touches.length !== 1) return;
      const delta = e.touches[0].clientY - startYRef.current;
      if (delta <= 0) {
        currentYRef.current = 0;
        setDragY(0);
        return;
      }
      const clamped = Math.min(MAX_DRAG_PX, delta);
      currentYRef.current = clamped;
      setDragY(clamped);
    },
    [enabled]
  );

  const onTouchEnd = useCallback(() => {
    if (!enabled || startYRef.current === null) return;
    const distance = currentYRef.current;
    reset();
    if (distance >= DISMISS_THRESHOLD_PX) {
      onClose?.();
    }
  }, [enabled, onClose, reset]);

  const sheetStyle =
    dragY > 0
      ? {
          transform: `translate3d(0, ${dragY}px, 0)`,
          opacity: Math.max(0.55, 1 - dragY / 320),
          transition: dragging ? 'none' : 'transform 180ms ease-out, opacity 180ms ease-out',
        }
      : undefined;

  const handleProps = {
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    onTouchCancel: reset,
  };

  return { sheetStyle, handleProps };
}
