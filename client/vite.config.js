import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const REPO = 'tse1330/kawalduit';
const LATEST_RELEASE_URL = `https://api.github.com/repos/${REPO}/releases/latest`;
const LATEST_TAG_URL = `https://api.github.com/repos/${REPO}/tags?per_page=1`;
const SEMVER_CORE_RE = /^v?(\d+\.\d+\.\d+)/i;

function extractCoreTag(value) {
  const match = String(value || '').trim().match(SEMVER_CORE_RE);
  return match ? match[1] : '';
}

function getActiveBranch() {
  const envBranch = (process.env.CF_PAGES_BRANCH || process.env.GITHUB_REF_NAME || '').trim();
  if (envBranch) return envBranch;
  try {
    return execSync('git rev-parse --abbrev-ref HEAD', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
  } catch {
    return '';
  }
}

function formatVersion(tag, branch) {
  const core = extractCoreTag(tag);
  if (!core) return '';
  return branch === 'dev' ? `v${core}-dev` : `v${core}`;
}

async function fetchJsonWithTimeout(url, timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'kawalduit-build',
      },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function resolveRemoteTag() {
  const release = await fetchJsonWithTimeout(LATEST_RELEASE_URL);
  const releaseTag = extractCoreTag(release?.tag_name);
  if (releaseTag) return releaseTag;

  const tags = await fetchJsonWithTimeout(LATEST_TAG_URL);
  if (Array.isArray(tags) && tags.length > 0) {
    const tag = extractCoreTag(tags[0]?.name);
    if (tag) return tag;
  }

  try {
    const output = execSync('git ls-remote --tags --refs --sort=-v:refname origin', {
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 8000,
    }).toString();
    for (const line of output.split('\n')) {
      const ref = line.split('\t')[1] || '';
      const rawTag = ref.replace(/^refs\/tags\//, '');
      const core = extractCoreTag(rawTag);
      if (core) return core;
    }
  } catch {
    return '';
  }

  return '';
}

async function resolveAppVersion() {
  const branch = getActiveBranch();
  const envVersion = String(process.env.VITE_APP_VERSION || '').trim();
  if (envVersion) return formatVersion(envVersion, branch);

  const remoteTag = await resolveRemoteTag();
  return formatVersion(remoteTag, branch);
}

export default defineConfig(async () => {
  const appVersion = await resolveAppVersion();

  return {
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
  };
});
