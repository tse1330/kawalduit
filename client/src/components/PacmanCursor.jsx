import { useEffect, useRef } from 'react';

const DOT_SPACING = 8;
const PACMAN_SPEED = 2400;
const PACMAN_RADIUS = 10;
const MAX_DOTS = 40;
const MAX_CHASE_DISTANCE = 90;

export default function PacmanCursor() {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const isTouchOrCoarse =
      window.matchMedia?.('(pointer: coarse)')?.matches ||
      'ontouchstart' in window;
    if (isTouchOrCoarse) return undefined;

    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return undefined;

    let width = 0;
    let height = 0;
    let animationFrame = 0;
    let lastFrameTime = 0;
    let lastPointer = null;
    let pacman = null;
    let distanceToNextDot = DOT_SPACING;
    let rotation = 0;
    let visible = false;
    const dots = [];
    let activeTheme = document.documentElement.getAttribute('data-theme');
    let dotColor = getDotColor();

    function getDotColor() {
      const style = window.getComputedStyle(document.documentElement);
      return (
        style.getPropertyValue('--kd-accent').trim() ||
        style.getPropertyValue('--kd-border').trim() ||
        '#22d3ee'
      );
    }

    function resizeCanvas() {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      if (visible) scheduleDraw();
    }

    function scheduleDraw() {
      if (!animationFrame) {
        animationFrame = window.requestAnimationFrame(draw);
      }
    }

    function addDotsAlongPath(from, to) {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const distance = Math.hypot(dx, dy);
      if (!distance) return;

      const directionX = dx / distance;
      const directionY = dy / distance;
      let distanceAlongPath = distanceToNextDot;

      while (distanceAlongPath <= distance) {
        dots.push({
          x: from.x + directionX * distanceAlongPath,
          y: from.y + directionY * distanceAlongPath,
        });
        distanceAlongPath += DOT_SPACING;
      }

      distanceToNextDot = distanceAlongPath - distance;
      if (dots.length > MAX_DOTS) dots.splice(0, dots.length - MAX_DOTS);
    }

    function handlePointerMove(event) {
      if (event.pointerType === 'touch') return;

      const nextPointer = { x: event.clientX, y: event.clientY };
      if (!lastPointer) {
        pacman = { ...nextPointer };
        lastPointer = nextPointer;
        visible = true;
        scheduleDraw();
        return;
      }

      addDotsAlongPath(lastPointer, nextPointer);
      lastPointer = nextPointer;
      visible = true;
      scheduleDraw();
    }

    function handlePointerLeave() {
      visible = false;
      scheduleDraw();
    }

    function drawPacman(time) {
      if (!pacman || !visible) return;

      const mouthAngle = 0.12 + ((Math.sin(time / 75) + 1) / 2) * 0.48;
      context.beginPath();
      context.moveTo(pacman.x, pacman.y);
      context.arc(
        pacman.x,
        pacman.y,
        PACMAN_RADIUS,
        rotation + mouthAngle,
        rotation + Math.PI * 2 - mouthAngle,
      );
      context.closePath();
      context.fillStyle = '#ffd400';
      context.fill();
      context.lineWidth = 2;
      context.strokeStyle = '#171717';
      context.stroke();

      context.beginPath();
      context.arc(
        pacman.x + Math.cos(rotation - 0.8) * 4.5,
        pacman.y + Math.sin(rotation - 0.8) * 4.5,
        1.4,
        0,
        Math.PI * 2,
      );
      context.fillStyle = '#171717';
      context.fill();
    }

    function draw(time) {
      const elapsed = lastFrameTime ? Math.min((time - lastFrameTime) / 1000, 0.05) : 0;
      lastFrameTime = time;
      context.clearRect(0, 0, width, height);

      const theme = document.documentElement.getAttribute('data-theme');
      if (theme !== activeTheme) {
        activeTheme = theme;
        dotColor = getDotColor();
      }

      if (visible) {
        for (const dot of dots) {
          context.beginPath();
          context.arc(dot.x, dot.y, 3, 0, Math.PI * 2);
          context.fillStyle = dotColor;
          context.fill();
          context.lineWidth = 1;
          context.strokeStyle = '#171717';
          context.stroke();
        }

        if (pacman && dots[0]) {
          const target = dots[0];
          const dx = target.x - pacman.x;
          const dy = target.y - pacman.y;
          const distance = Math.hypot(dx, dy);
          if (distance > MAX_CHASE_DISTANCE) {
            pacman = { ...lastPointer };
            dots.length = 0;
            distanceToNextDot = DOT_SPACING;
          } else if (distance > 0) {
            const angle = Math.atan2(dy, dx);
            const rotationDifference = Math.atan2(
              Math.sin(angle - rotation),
              Math.cos(angle - rotation),
            );
            rotation += rotationDifference * Math.min(elapsed * 12, 1);
            const step = Math.min(distance, PACMAN_SPEED * elapsed);
            pacman.x += (dx / distance) * step;
            pacman.y += (dy / distance) * step;
            if (step === distance) dots.shift();
          }
        }

        drawPacman(time);
      }

      animationFrame = 0;
      if (visible) scheduleDraw();
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
      window.cancelAnimationFrame(animationFrame);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999]"
    />
  );
}
