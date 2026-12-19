import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const COLOR_TYPE_CHANNELS = {
  0: 1, // Grayscale
  2: 3, // RGB
  3: 1, // Palette
  4: 2, // Grayscale + Alpha
  6: 4, // RGBA
};

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

/**
 * Verifies PNG signature, chunk structure, CRC32 checksums, IHDR metadata,
 * zlib-inflated IDAT scanline filter bytes (0x00), and expected colors.
 */
function verifyPng(filePath, expectedSize) {
  assert(fs.existsSync(filePath), `Missing PNG file: ${filePath}`);
  const buf = fs.readFileSync(filePath);
  assert(buf.length > 8, `PNG file too small: ${filePath}`);
  assert(buf.subarray(0, 8).equals(PNG_SIGNATURE), `Invalid PNG signature in ${filePath}`);

  let offset = 8;
  let ihdr = null;
  let sawIend = false;
  const idatChunks = [];
  const chunks = [];

  while (offset < buf.length) {
    assert(offset + 12 <= buf.length, `Truncated chunk header at offset ${offset} in ${filePath}`);
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    assert(dataEnd + 4 <= buf.length, `Truncated chunk ${type} in ${filePath}`);

    const data = buf.subarray(dataStart, dataEnd);
    const storedCrc = buf.readUInt32BE(dataEnd);
    const computedCrc = zlib.crc32(buf.subarray(offset + 4, dataEnd)) >>> 0;
    assert(
      storedCrc === computedCrc,
      `CRC32 mismatch in chunk ${type} of ${filePath}: stored=0x${storedCrc.toString(16)}, computed=0x${computedCrc.toString(16)}`
    );

    chunks.push({ type, length });

    if (type === 'IHDR') {
      assert(chunks.length === 1, `IHDR must be first chunk in ${filePath}`);
      assert(length === 13, `Invalid IHDR length ${length} in ${filePath}`);
      ihdr = {
        width: data.readUInt32BE(0),
        height: data.readUInt32BE(4),
        bitDepth: data[8],
        colorType: data[9],
        compression: data[10],
        filter: data[11],
        interlace: data[12],
      };
      assert(ihdr.width === expectedSize, `Expected width ${expectedSize}, got ${ihdr.width} in ${filePath}`);
      assert(ihdr.height === expectedSize, `Expected height ${expectedSize}, got ${ihdr.height} in ${filePath}`);
      assert(ihdr.bitDepth === 8, `Expected bitDepth 8, got ${ihdr.bitDepth} in ${filePath}`);
      assert(ihdr.colorType === 6, `Expected RGBA colorType 6, got ${ihdr.colorType} in ${filePath}`);
      assert(ihdr.compression === 0, `Invalid compression method ${ihdr.compression} in ${filePath}`);
      assert(ihdr.filter === 0, `Invalid filter method ${ihdr.filter} in ${filePath}`);
      assert(ihdr.interlace === 0, `Expected non-interlaced PNG, got ${ihdr.interlace} in ${filePath}`);
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      assert(length === 0, `IEND chunk must have length 0 in ${filePath}`);
      sawIend = true;
      offset = dataEnd + 4;
      break;
    }

    offset = dataEnd + 4;
  }

  assert(ihdr !== null, `Missing IHDR chunk in ${filePath}`);
  assert(idatChunks.length > 0, `Missing IDAT chunk in ${filePath}`);
  assert(sawIend, `Missing IEND chunk in ${filePath}`);
  assert(offset === buf.length, `Unexpected trailing bytes (${buf.length - offset}) after IEND in ${filePath}`);

  const compressed = Buffer.concat(idatChunks);
  const inflated = zlib.inflateSync(compressed);
  const channels = COLOR_TYPE_CHANNELS[ihdr.colorType];
  const bytesPerRow = 1 + ihdr.width * channels;
  const expectedInflatedLength = ihdr.height * bytesPerRow;
  assert(
    inflated.length === expectedInflatedLength,
    `Inflated IDAT length ${inflated.length} !== expected ${expectedInflatedLength} in ${filePath}`
  );

  let nonZeroFilterRows = 0;
  let darkCharcoalPixels = 0;
  let goldAccentPixels = 0;

  for (let y = 0; y < ihdr.height; y++) {
    const rowStart = y * bytesPerRow;
    if (inflated[rowStart] !== 0x00) {
      nonZeroFilterRows++;
    }
    for (let x = 0; x < ihdr.width; x++) {
      const px = rowStart + 1 + x * channels;
      const r = inflated[px];
      const g = inflated[px + 1];
      const b = inflated[px + 2];
      const a = inflated[px + 3];
      if (a > 200 && r === 0x0f && g === 0x0f && b === 0x11) {
        darkCharcoalPixels++;
      }
      if (a > 200 && r >= 180 && g >= 140 && b <= 130) {
        goldAccentPixels++;
      }
    }
  }

  assert(
    nonZeroFilterRows === 0,
    `Expected filter byte 0x00 on every row in ${filePath}, found ${nonZeroFilterRows} non-zero rows`
  );
  assert(darkCharcoalPixels > 0, `Missing #0F0F11 dark charcoal pixels in ${filePath}`);
  assert(goldAccentPixels > 0, `Missing champagne gold (#D4AF37) accent pixels in ${filePath}`);

  return {
    filePath,
    bytes: buf.length,
    dimensions: `${ihdr.width}x${ihdr.height}`,
    chunks: chunks.map((c) => `${c.type}(${c.length})`).join(', '),
    darkCharcoalPixels,
    goldAccentPixels,
  };
}

function verifyManifest(manifestPath) {
  assert(fs.existsSync(manifestPath), `Missing manifest: ${manifestPath}`);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  const expectedFields = {
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#0B090A',
    theme_color: '#0B090A',
  };

  for (const [key, value] of Object.entries(expectedFields)) {
    assert(manifest[key] === value, `manifest.${key} must be "${value}", got "${manifest[key]}"`);
  }

  assert(Array.isArray(manifest.icons), 'manifest.icons must be an array');
  for (const [src, sizes] of [
    ['/icon-192.png', '192x192'],
    ['/icon-512.png', '512x512'],
  ]) {
    const icon = manifest.icons.find((item) => item.src === src);
    assert(icon, `manifest.icons missing entry for ${src}`);
    assert(icon.sizes === sizes, `${src} sizes must be "${sizes}", got "${icon.sizes}"`);
    assert(icon.type === 'image/png', `${src} type must be "image/png", got "${icon.type}"`);
    assert(icon.purpose === 'any maskable', `${src} purpose must be "any maskable", got "${icon.purpose}"`);
  }
}

function verifyServiceWorker(swPath, mainPath) {
  assert(fs.existsSync(swPath), `Missing service worker: ${swPath}`);
  assert(fs.existsSync(mainPath), `Missing entry file: ${mainPath}`);

  const swSource = fs.readFileSync(swPath, 'utf8');
  for (const eventName of ['install', 'activate', 'fetch']) {
    assert(
      new RegExp(`addEventListener\\(['"\`]${eventName}['"\`]`).test(swSource),
      `sw.js missing "${eventName}" event listener`
    );
  }
  assert(/clients\.claim\s*\(/.test(swSource), 'sw.js activate handler must call clients.claim()');

  const mainSource = fs.readFileSync(mainPath, 'utf8');
  assert(
    /navigator\.serviceWorker\.register\(\s*['"]\/sw\.js['"]/.test(mainSource),
    'client/src/main.jsx must register /sw.js'
  );
}

function main() {
  const rootDir = process.cwd();
  const targetDir = process.argv[2] ? path.resolve(rootDir, process.argv[2]) : path.join(rootDir, 'client/public');

  const icon192 = verifyPng(path.join(targetDir, 'icon-192.png'), 192);
  const icon512 = verifyPng(path.join(targetDir, 'icon-512.png'), 512);
  verifyManifest(path.join(targetDir, 'manifest.json'));
  verifyServiceWorker(path.join(targetDir, 'sw.js'), path.join(rootDir, 'client/src/main.jsx'));

  console.log('PWA verification passed:');
  for (const icon of [icon192, icon512]) {
    console.log(
      `- ${path.relative(rootDir, icon.filePath)}: ${icon.dimensions}, ${icon.bytes} bytes, chunks=[${icon.chunks}], filter=0x00, CRC32=OK, charcoalPx=${icon.darkCharcoalPixels}, goldPx=${icon.goldAccentPixels}`
    );
  }
  console.log(`- ${path.relative(rootDir, path.join(targetDir, 'manifest.json'))}: OK`);
  console.log(`- ${path.relative(rootDir, path.join(targetDir, 'sw.js'))}: OK`);
}

main();
