import React, { useRef, useState } from 'react';

const VIEWPORT_SIZE = 240;
const OUTPUT_SIZE = 256;
const MAX_AVATAR_LENGTH = 40_000;

function clampOffset(offset, zoom, imageSize) {
  const maxX = Math.max(0, (imageSize.width * zoom - VIEWPORT_SIZE) / 2);
  const maxY = Math.max(0, (imageSize.height * zoom - VIEWPORT_SIZE) / 2);
  return {
    x: Math.min(maxX, Math.max(-maxX, offset.x)),
    y: Math.min(maxY, Math.max(-maxY, offset.y)),
  };
}

function exportCroppedImage(image, imageSize, zoom, offset) {
  const canvas = document.createElement('canvas');
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas tidak didukung browser ini.');

  const displayScale = (imageSize.width * zoom) / image.naturalWidth;
  const imageLeft = (VIEWPORT_SIZE - imageSize.width * zoom) / 2 + offset.x;
  const imageTop = (VIEWPORT_SIZE - imageSize.height * zoom) / 2 + offset.y;
  const sourceX = Math.max(0, -imageLeft / displayScale);
  const sourceY = Math.max(0, -imageTop / displayScale);
  const sourceWidth = Math.min(image.naturalWidth - sourceX, VIEWPORT_SIZE / displayScale);
  const sourceHeight = Math.min(image.naturalHeight - sourceY, VIEWPORT_SIZE / displayScale);

  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    OUTPUT_SIZE,
    OUTPUT_SIZE
  );

  let webp = '';
  try {
    webp = canvas.toDataURL('image/webp', 0.85);
  } catch {
    webp = '';
  }
  const preferredType = webp.startsWith('data:image/webp;base64,') ? 'image/webp' : 'image/jpeg';
  const qualities = [0.85, 0.75, 0.65, 0.55, 0.45];
  for (const quality of qualities) {
    const dataUrl = canvas.toDataURL(preferredType, quality);
    if (dataUrl.length <= MAX_AVATAR_LENGTH) return dataUrl;
  }
  throw new Error('Hasil potongan terlalu besar. Coba pilih gambar lain.');
}

export default function AvatarCropper({ src, onCancel, onConfirm }) {
  const imageRef = useRef(null);
  const dragRef = useRef(null);
  const [imageSize, setImageSize] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [savingCrop, setSavingCrop] = useState(false);

  function handleImageLoad(event) {
    const image = event.currentTarget;
    if (!image.naturalWidth || !image.naturalHeight) {
      setError('Gagal memuat gambar. Pilih file gambar lain.');
      return;
    }
    const scale = Math.max(
      VIEWPORT_SIZE / image.naturalWidth,
      VIEWPORT_SIZE / image.naturalHeight
    );
    setImageSize({
      width: image.naturalWidth * scale,
      height: image.naturalHeight * scale,
    });
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setError('');
  }

  function handlePointerDown(event) {
    if (!imageSize || savingCrop) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offset,
    };
    setDragging(true);
  }

  function handlePointerMove(event) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    setOffset(
      clampOffset(
        {
          x: drag.offset.x + event.clientX - drag.startX,
          y: drag.offset.y + event.clientY - drag.startY,
        },
        zoom,
        imageSize
      )
    );
  }

  function handlePointerUp(event) {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function changeZoom(nextZoom) {
    const clampedZoom = Math.min(3, Math.max(1, nextZoom));
    setZoom(clampedZoom);
    if (imageSize) setOffset((current) => clampOffset(current, clampedZoom, imageSize));
  }

  async function handleConfirm() {
    if (!imageRef.current || !imageSize || savingCrop) return;
    setSavingCrop(true);
    setError('');
    try {
      const croppedImage = exportCroppedImage(imageRef.current, imageSize, zoom, offset);
      await onConfirm(croppedImage);
    } catch (cropError) {
      setError(cropError.message || 'Gagal memotong gambar.');
    } finally {
      setSavingCrop(false);
    }
  }

  const renderedWidth = imageSize ? imageSize.width * zoom : 0;
  const renderedHeight = imageSize ? imageSize.height * zoom : 0;

  return (
    <div className="mt-5 flex flex-col items-center font-mono">
      <p className="mb-3 text-center text-xs opacity-75">
        Geser foto untuk mengatur posisi avatar.
      </p>

      <div
        className={`relative h-60 w-60 max-w-full touch-none select-none overflow-hidden border-2 border-current bg-black/80 ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="group"
        aria-label="Area potong avatar persegi"
      >
        <img
          ref={imageRef}
          src={src}
          alt=""
          draggable="false"
          onLoad={handleImageLoad}
          onError={() => setError('Gagal memuat gambar. Pilih file gambar lain.')}
          className="pointer-events-none absolute max-w-none"
          style={{
            display: imageSize ? 'block' : 'none',
            width: renderedWidth,
            height: renderedHeight,
            left: `calc(50% + ${offset.x}px)`,
            top: `calc(50% + ${offset.y}px)`,
            transform: 'translate(-50%, -50%)',
            transition: dragging
              ? 'none'
              : 'width 80ms ease, height 80ms ease, left 80ms ease, top 80ms ease',
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
          style={{
            backgroundImage:
              'linear-gradient(to right, transparent 33.1%, color-mix(in srgb, var(--kd-text) 35%, transparent) 33.33%, transparent 33.6%, transparent 66.4%, color-mix(in srgb, var(--kd-text) 35%, transparent) 66.67%, transparent 66.9%), linear-gradient(to bottom, transparent 33.1%, color-mix(in srgb, var(--kd-text) 35%, transparent) 33.33%, transparent 33.6%, transparent 66.4%, color-mix(in srgb, var(--kd-text) 35%, transparent) 66.67%, transparent 66.9%)',
          }}
        />
      </div>

      {error && (
        <p role="alert" className="mt-3 text-center text-xs font-bold text-rose-500">
          {error}
        </p>
      )}

      <div className="mt-4 flex w-full max-w-60 items-center gap-3">
        <button
          type="button"
          onClick={() => changeZoom(zoom - 0.05)}
          disabled={zoom <= 1 || !imageSize || savingCrop}
          aria-label="Perkecil foto"
          className="pixel-btn-sm kd-surface-alt h-9 w-9 shrink-0 text-lg font-bold disabled:opacity-40"
        >
          −
        </button>
        <input
          type="range"
          min="1"
          max="3"
          step="0.05"
          value={zoom}
          onChange={(event) => changeZoom(Number(event.target.value))}
          disabled={!imageSize || savingCrop}
          aria-label={`Zoom foto ${zoom.toFixed(2)} kali`}
          className="w-full accent-[var(--kd-accent)]"
        />
        <button
          type="button"
          onClick={() => changeZoom(zoom + 0.05)}
          disabled={zoom >= 3 || !imageSize || savingCrop}
          aria-label="Perbesar foto"
          className="pixel-btn-sm kd-surface-alt h-9 w-9 shrink-0 text-lg font-bold disabled:opacity-40"
        >
          +
        </button>
      </div>
      <span className="mt-1 text-[11px] opacity-70">{zoom.toFixed(2)}x</span>

      <div className="mt-5 flex w-full justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={savingCrop}
          className="pixel-btn-sm kd-surface-alt px-3.5 py-2 text-xs font-bold disabled:opacity-50"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={!imageSize || savingCrop}
          className="pixel-btn kd-accent-btn px-3.5 py-2 text-xs font-bold disabled:opacity-50"
        >
          {savingCrop ? 'Memproses...' : 'Potong & Simpan'}
        </button>
      </div>

    </div>
  );
}
