import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function normalizeVersion(value) {
  return String(value || '').trim().replace(/^v/i, '');
}

function resolveAppVersion() {
  const envVersion = normalizeVersion(process.env.VITE_APP_VERSION);
  if (envVersion) return envVersion;

  try {
    const gitTag = normalizeVersion(
      execSync('git describe --tags --abbrev=0', {
        stdio: ['ignore', 'pipe', 'ignore'],
      }).toString()
    );
    if (gitTag) return gitTag;
  } catch {
    // Fall back to package.json when git metadata or tags are unavailable.
  }

  try {
    const pkg = JSON.parse(
      readFileSync(new URL('./package.json', import.meta.url), 'utf8')
    );
    const pkgVersion = normalizeVersion(pkg.version);
    if (pkgVersion) return pkgVersion;
  } catch {
    // Ignore read errors and fall back to default.
  }

  return '1.0.5';
}

const appVersion = resolveAppVersion();

export default defineConfig({
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('/node_modules/')) return undefined;
          if (
            id.includes('/node_modules/react/') ||
            id.includes('/node_modules/react-dom/') ||
            id.includes('/node_modules/scheduler/')
          ) {
            return 'vendor-react';
          }
          if (id.includes('/node_modules/recharts/') || id.includes('/node_modules/d3-')) {
            return 'vendor-charts';
          }
          if (id.includes('/node_modules/lucide-react/')) return 'vendor-icons';
          return undefined;
        },
      },
    },
  },
  server: {
    host: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8788',
        changeOrigin: true,
      },
    },
  },
});
