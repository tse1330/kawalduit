import { useEffect, useRef } from 'react';

export default function PacmanCursor() {
  const canvasRef = useRef(null);

  useEffect(() => {
    // Matiin otomatis di layar sentuh (Android/iOS PWA) biar nggak nyangkut pas tap
    const isTouchDevice =
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window;
    if (isTouchDevice) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let animationFrameId;
    let width = window.innerWidth;
    let height = window.innerHeight;

    // Biar tajam di layar Retina / Windows scaling
    const handleResize = () => {
      const dpr = window.devicePixelRatio || 1;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const mouse = { x: -100, y: -100, active: false };
    const lastDotPos = { x: -100, y: -100 };
    const pacman = { x: -100, y: -100, angle: 0, mouthTimer: 0 };
    const dots = [];

    const DOT_SPACING = 24;   // Jarak antar titik yang ditinggal pointer
    const MAX_DOTS = 28;      // Batas antrean titik biar enteng 60fps
    const PACMAN_RADIUS = 11; // Ukuran Pac-Man

    const handleMouseMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;

      if (!mouse.active) {
        mouse.active = true;
        pacman.x = mouse.x - 28;
        pacman.y = mouse.y;
        lastDotPos.x = mouse.x;
        lastDotPos.y = mouse.y;
        return;
      }

      // Drop titik baru tiap pointer geser sejauh DOT_SPACING
      const dx = mouse.x - lastDotPos.x;
      const dy = mouse.y - lastDotPos.y;
      const dist = Math.hypot(dx, dy);

      if (dist >= DOT_SPACING) {
        dots.push({ x: mouse.x, y: mouse.y });
        if (dots.length > MAX_DOTS) dots.shift();
        lastDotPos.x = mouse.x;
        lastDotPos.y = mouse.y;
      }
    };

    const handleMouseLeave = () => {
      mouse.active = false;
      dots.length = 0;
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      if (mouse.active) {
        // 1. Gambar jejak titik makanan
        for (let i = 0; i < dots.length; i++) {
          const dot = dots[i];
          const alpha = 0.4 + (i / Math.max(dots.length, 1)) * 0.6;

          ctx.beginPath();
          ctx.arc(dot.x, dot.y, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(250, 204, 21, ${alpha})`;
          ctx.fill();

          // Outline tipis biar tetap kontras di tema terang / Solar
          ctx.lineWidth = 1;
          ctx.strokeStyle = `rgba(120, 53, 15, ${alpha * 0.55})`;
          ctx.stroke();
        }

        // 2. Kejar titik paling awal, atau parkir manis di belakang ujung kursor
        const hasDots = dots.length > 0;
        const targetX = hasDots
          ? dots[0].x
          : mouse.x - Math.cos(pacman.angle) * 24;
        const targetY = hasDots
          ? dots[0].y
          : mouse.y - Math.sin(pacman.angle) * 24;

        const dx = targetX - pacman.x;
        const dy = targetY - pacman.y;
        const dist = Math.hypot(dx, dy);

        const speed = hasDots ? Math.max(4.5, dist * 0.16) : dist * 0.12;

        if (dist > 1) {
          pacman.x += (dx / dist) * Math.min(speed, dist);
          pacman.y += (dy / dist) * Math.min(speed, dist);

          // Rotasi mulus ngikutin arah gerak
          const targetAngle = Math.atan2(dy, dx);
          let diff = targetAngle - pacman.angle;
          while (diff < -Math.PI) diff += Math.PI * 2;
          while (diff > Math.PI) diff -= Math.PI * 2;
          pacman.angle += diff * 0.25;
        }

        // Makan titik pas ketangkep
        if (hasDots && dist < PACMAN_RADIUS + 4) {
          dots.shift();
        }

        // 3. Animasi buka-tutup mulut
        pacman.mouthTimer += hasDots ? 0.32 : 0.08;
        const mouthOpen = hasDots
          ? 0.12 + Math.abs(Math.sin(pacman.mouthTimer)) * 0.55
          : 0.12;

        // 4. Gambar body & mata Pac-Man
        ctx.save();
        ctx.translate(pacman.x, pacman.y);
        ctx.rotate(pacman.angle);

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, PACMAN_RADIUS, mouthOpen, Math.PI * 2 - mouthOpen);
        ctx.closePath();

        ctx.fillStyle = '#FACC15';
        ctx.shadowColor = 'rgba(250, 204, 21, 0.45)';
        ctx.shadowBlur = 8;
        ctx.fill();

        ctx.lineWidth = 1.2;
        ctx.strokeStyle = '#92400E';
        ctx.stroke();

        // Mata menyesuaikan biar nggak kebalik pas nengok ke kiri
        const isFacingLeft = Math.abs(pacman.angle) > Math.PI / 2;
        ctx.beginPath();
        ctx.arc(2, isFacingLeft ? 5 : -5, 1.6, 0, Math.PI * 2);
        ctx.fillStyle = '#18181B';
        ctx.fill();

        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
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