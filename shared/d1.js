import { validatePinStrength } from './pinValidation.js';

export const ALLOWED_WALLET_TYPES = ['BANK', 'EWALLET', 'CASH'];
export const ALLOWED_TX_TYPES = ['INCOME', 'EXPENSE', 'TRANSFER'];

const MAX_AUTH_FAILURES = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const MAX_LOCK_DURATION_MS = 24 * 60 * 60 * 1000;
const DEFAULT_MAX_JSON_BYTES = 64 * 1024;
const FORBIDDEN_JSON_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PBKDF2_ITERATIONS = 100_000;
const MAX_PBKDF2_ITERATIONS = 100_000;
const PIN_HASH_SCHEME = 'pbkdf2-sha256';
const MAX_TX_NOTE_LENGTH = 500;

let schemaEnsured = false;
let schemaEnsurePromise = null;

function bytesToHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(value) {
  if (typeof value !== 'string' || value.length % 2 !== 0 || !/^[\da-f]+$/i.test(value)) {
    return null;
  }
  return Uint8Array.from(value.match(/.{2}/g), (byte) => Number.parseInt(byte, 16));
}

function constantTimeEqualBytes(left, right) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let i = 0; i < left.length; i++) {
    difference |= left[i] ^ right[i];
  }
  return difference === 0;
}

export function constantTimeEqualText(left, right) {
  const enc = new TextEncoder();
  const a = enc.encode(String(left ?? ''));
  const b = enc.encode(String(right ?? ''));
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (a[i] || 0) ^ (b[i] || 0);
  }
  return diff === 0;
}

export function generateSessionToken() {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
}

export function hasNullByte(value) {
  return typeof value === 'string' && value.includes('\0');
}

function hasForbiddenKeys(value, depth = 0) {
  if (depth > 8 || value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasForbiddenKeys(item, depth + 1));
  }
  for (const key of Object.keys(value)) {
    if (FORBIDDEN_JSON_KEYS.has(key)) return true;
    if (hasForbiddenKeys(value[key], depth + 1)) return true;
  }
  return false;
}

async function derivePinHash(pin, salt, iterations) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(String(pin)),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const hashBuffer = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    256,
  );
  return new Uint8Array(hashBuffer);
}

export async function hashPin(pin) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivePinHash(pin, salt, PBKDF2_ITERATIONS);
  return `${PIN_HASH_SCHEME}$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(hash)}`;
}

export async function verifyPinHash(pin, storedHash) {
  if (typeof storedHash !== 'string') {
    await derivePinHash(pin, new Uint8Array(16), PBKDF2_ITERATIONS);
    return { valid: false, needsRehash: false };
  }

  const legacyHash = hexToBytes(storedHash);
  if (legacyHash?.length === 32) {
    const digest = new Uint8Array(
      await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(pin))),
    );
    const valid = constantTimeEqualBytes(digest, legacyHash);
    return {
      valid,
      needsRehash: valid,
    };
  }

  const [scheme, iterationText, saltText, hashText, ...extra] = storedHash.split('$');
  const iterations = Number(iterationText);
  const salt = hexToBytes(saltText);
  const expectedHash = hexToBytes(hashText);
  if (
    scheme !== PIN_HASH_SCHEME ||
    extra.length > 0 ||
    !/^\d+$/.test(iterationText) ||
    !Number.isSafeInteger(iterations) ||
    iterations < 1 ||
    iterations > MAX_PBKDF2_ITERATIONS ||
    salt?.length !== 16 ||
    expectedHash?.length !== 32
  ) {
    return { valid: false, needsRehash: false };
  }

  const actualHash = await derivePinHash(pin, salt, iterations);
  const valid = constantTimeEqualBytes(actualHash, expectedHash);
  return {
    valid,
    needsRehash: valid && iterations < PBKDF2_ITERATIONS,
  };
}

async function ensureColumns(db, tableName, columns) {
  let existing = new Set();
  try {
    const result = await db.prepare(`PRAGMA table_info(${tableName})`).all();
    existing = new Set((result?.results || []).map((column) => column.name));
    if (existing.size === 0) return false;
  } catch {
    return false;
  }
  let addedAny = false;
  for (const [name, definition] of Object.entries(columns)) {
    if (existing.has(name)) continue;
    try {
      await db.prepare(`ALTER TABLE ${tableName} ADD COLUMN ${name} ${definition}`).run();
      addedAny = true;
    } catch (err) {
      if (!String(err?.message || err).includes('duplicate column name')) {
        console.warn(`ensureColumns skipped ${tableName}.${name}:`, err?.message || err);
      }
    }
  }
  return addedAny;
}

async function rebuildBudgetsWithUserUnique(db) {
  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS budgets_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL DEFAULT 'niko',
        category TEXT NOT NULL,
        monthly_limit INTEGER NOT NULL CHECK(monthly_limit > 0),
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, category)
      )
    `),
    db.prepare(`
      INSERT OR IGNORE INTO budgets_new (id, user_id, category, monthly_limit, updated_at)
      SELECT id, user_id, category, monthly_limit, updated_at FROM budgets
    `),
    db.prepare('DROP TABLE budgets'),
    db.prepare('ALTER TABLE budgets_new RENAME TO budgets'),
  ]);
}

export async function ensureMultiUserSchema(db, env) {
  if (schemaEnsured) return;
  if (schemaEnsurePromise) {
    await schemaEnsurePromise;
    return;
  }

  schemaEnsurePromise = (async () => {
    await db
      .prepare(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          username TEXT UNIQUE NOT NULL,
          pin_hash TEXT NOT NULL,
          display_name TEXT,
          avatar_url TEXT,
          recovery_hash TEXT,
          recovery_code_hash TEXT,
          recovery_code TEXT,
          created_at TEXT NOT NULL
        )
      `)
      .run();

    await db
      .prepare(`
        CREATE TABLE IF NOT EXISTS sessions (
          token TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          expires_at INTEGER NOT NULL,
          created_at INTEGER NOT NULL
        )
      `)
      .run();

    await db
      .prepare(`
        CREATE TABLE IF NOT EXISTS budgets (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id TEXT NOT NULL DEFAULT 'niko',
          category TEXT NOT NULL,
          monthly_limit INTEGER NOT NULL CHECK(monthly_limit > 0),
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(user_id, category)
        )
      `)
      .run();

    await db
      .prepare(`
        CREATE TABLE IF NOT EXISTS auth_attempts (
          key TEXT PRIMARY KEY,
          failures INTEGER NOT NULL DEFAULT 0,
          locked_until TEXT,
          updated_at TEXT NOT NULL
        )
      `)
      .run();

    await db
      .prepare(`
        CREATE TABLE IF NOT EXISTS app_settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )
      `)
      .run();

    await ensureColumns(db, 'users', {
      display_name: 'TEXT',
      avatar_url: 'TEXT',
      recovery_hash: 'TEXT',
      recovery_code_hash: 'TEXT',
      recovery_code: 'TEXT',
    });

    await ensureColumns(db, 'sessions', {
      user_id: 'TEXT',
      expires_at: 'INTEGER',
      created_at: 'INTEGER',
    });

    await ensureColumns(db, 'wallets', {
      user_id: "TEXT NOT NULL DEFAULT 'niko'",
      is_archived: 'INTEGER NOT NULL DEFAULT 0',
      initial_balance: 'INTEGER NOT NULL DEFAULT 0',
      updated_at: 'TEXT',
    });

    await ensureColumns(db, 'transactions', {
      user_id: "TEXT NOT NULL DEFAULT 'niko'",
      client_tx_id: 'TEXT',
      balance_applied: 'INTEGER NOT NULL DEFAULT 1',
    });

    const budgetsColumnAdded = await ensureColumns(db, 'budgets', {
      user_id: "TEXT NOT NULL DEFAULT 'niko'",
    });
    if (budgetsColumnAdded) {
      await rebuildBudgetsWithUserUnique(db);
    }

    await ensureColumns(db, 'auth_attempts', {
      failures: 'INTEGER NOT NULL DEFAULT 0',
      locked_until: 'TEXT',
      updated_at: "TEXT NOT NULL DEFAULT ''",
    });

    const indexStatements = [
      'CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)',
      'CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_wallets_user ON wallets(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON transactions(user_id, date DESC)',
      'CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_user_client_tx ON transactions(user_id, client_tx_id)',
      'CREATE INDEX IF NOT EXISTS idx_budgets_user_month ON budgets(user_id, month)',
    ];
    for (const sql of indexStatements) {
      try {
        await db.prepare(sql).run();
      } catch {
        // Ignore if table/column shape differs
      }
    }

    const appPin = env?.APP_PIN ? String(env.APP_PIN) : '';
    const ownerUsername =
      typeof env?.OWNER_USERNAME === 'string' ? env.OWNER_USERNAME.trim() : '';
    if (appPin) {
      const owner = await db.prepare("SELECT id FROM users WHERE id = 'niko'").first();
      if (!owner) {
        const pinHash = await hashPin(appPin);
        await db
          .prepare(
            `INSERT OR IGNORE INTO users (id, username, pin_hash, created_at) VALUES ('niko', ?, ?, ?)`
          )
          .bind(ownerUsername || 'niko', pinHash, new Date().toISOString())
          .run();
      }
    }

    schemaEnsured = true;
  })();

  try {
    await schemaEnsurePromise;
  } catch (err) {
    schemaEnsurePromise = null;
    throw err;
  }
}

export async function checkRateLimit(db, key) {
  const row = await db
    .prepare('SELECT failures, locked_until FROM auth_attempts WHERE key = ?')
    .bind(key)
    .first();

  if (!row || !row.locked_until) {
    return { limited: false, remainingMinutes: 0 };
  }

  const lockedUntilMs = Date.parse(row.locked_until);
  const nowMs = Date.now();
  if (!Number.isNaN(lockedUntilMs) && lockedUntilMs > nowMs) {
    const remainingMinutes = Math.max(1, Math.ceil((lockedUntilMs - nowMs) / 60000));
    return { limited: true, remainingMinutes };
  }

  return { limited: false, remainingMinutes: 0 };
}

export async function recordAuthFailure(db, key) {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const existing = await db
    .prepare('SELECT failures, locked_until FROM auth_attempts WHERE key = ?')
    .bind(key)
    .first();

  const prevFailures = Number(existing?.failures || 0);
  const prevLockedMs = existing?.locked_until ? Date.parse(existing.locked_until) : NaN;
  const isAlreadyPastLock = Number.isFinite(prevLockedMs) && prevLockedMs <= nowMs;
  const nextFailures = prevFailures + 1;

  if (nextFailures >= MAX_AUTH_FAILURES) {
    const lockStep = Math.max(0, nextFailures - MAX_AUTH_FAILURES);
    const lockMs = isAlreadyPastLock
      ? Math.min(MAX_LOCK_DURATION_MS, LOCK_DURATION_MS * 2 ** Math.min(lockStep + 1, 6))
      : Math.min(MAX_LOCK_DURATION_MS, LOCK_DURATION_MS * 2 ** Math.min(lockStep, 6));
    const lockedUntil = new Date(nowMs + lockMs).toISOString();
    await db
      .prepare(`
        INSERT INTO auth_attempts (key, failures, locked_until, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET
          failures = excluded.failures,
          locked_until = excluded.locked_until,
          updated_at = excluded.updated_at
      `)
      .bind(key, nextFailures, lockedUntil, nowIso)
      .run();
    return {
      locked: true,
      remaining: 0,
      remainingMinutes: Math.max(1, Math.ceil(lockMs / 60000)),
    };
  }

  await db
    .prepare(`
      INSERT INTO auth_attempts (key, failures, locked_until, updated_at)
      VALUES (?, ?, NULL, ?)
      ON CONFLICT(key) DO UPDATE SET
        failures = excluded.failures,
        locked_until = NULL,
        updated_at = excluded.updated_at
    `)
    .bind(key, nextFailures, nowIso)
    .run();
  return {
    locked: false,
    remaining: Math.max(0, MAX_AUTH_FAILURES - nextFailures),
    remainingMinutes: 0,
  };
}

export async function clearAuthFailures(db, key) {
  await db.prepare('DELETE FROM auth_attempts WHERE key = ?').bind(key).run();
}

export function generateRecoveryCode() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let raw = '';
  for (let i = 0; i < 8; i++) {
    raw += RECOVERY_ALPHABET[bytes[i] % RECOVERY_ALPHABET.length];
  }
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

export async function ensureUserRecoveryCode(db, userId, existingCode) {
  if (typeof existingCode === 'string' && existingCode.trim()) {
    return existingCode.trim();
  }
  const code = generateRecoveryCode();
  const codeHash = await hashPin(code);
  try {
    await db
      .prepare(
        'UPDATE users SET recovery_code = ?, recovery_code_hash = ?, recovery_hash = ? WHERE id = ?'
      )
      .bind(code, codeHash, codeHash, userId)
      .run();
    return code;
  } catch (err) {
    if (!String(err?.message || err).includes('no such column')) {
      throw err;
    }
    return '';
  }
}

export function generateStrongTempPin() {
  for (let attempt = 0; attempt < 50; attempt++) {
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    let pin = '';
    for (let i = 0; i < 6; i++) {
      pin += String(bytes[i] % 10);
    }
    if (validatePinStrength(pin).valid) {
      return pin;
    }
  }
  return '492715';
}

export function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cross-Origin-Opener-Policy': 'same-origin',
    },
  });
}

export async function readBoundedJson(request, maxBytes = DEFAULT_MAX_JSON_BYTES) {
  const contentLength = request.headers.get('content-length');
  if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > maxBytes) {
    return { body: null, tooLarge: true };
  }

  let size = 0;
  const chunks = [];
  try {
    const reader = request.body?.getReader();
    if (!reader) return { body: null, tooLarge: false };

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return { body: null, tooLarge: true };
      }
      chunks.push(value);
    }
  } catch {
    return { body: null, tooLarge: false };
  }

  if (size === 0) return { body: null, tooLarge: false };
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const text = new TextDecoder().decode(bytes);
    if (text.includes('\u0000')) return { body: null, tooLarge: false };
    const body = JSON.parse(text);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return { body: null, tooLarge: false };
    }
    if (hasForbiddenKeys(body)) {
      return { body: null, tooLarge: false };
    }
    return { body, tooLarge: false };
  } catch {
    return { body: null, tooLarge: false };
  }
}

export async function parseJsonBody(request, maxBytes = DEFAULT_MAX_JSON_BYTES) {
  const { body, tooLarge } = await readBoundedJson(request, maxBytes);
  if (tooLarge) return null;
  return body;
}

export function getTransactionSelectSql(whereClause = '') {
  return `
    SELECT
      t.id,
      t.type,
      t.amount,
      t.category,
      t.wallet_id,
      t.to_wallet_id,
      t.note,
      t.date,
      t.created_at,
      t.client_tx_id,
      w1.name AS wallet_name,
      w1.type AS wallet_type,
      w2.name AS to_wallet_name,
      w2.type AS to_wallet_type
    FROM transactions t
    JOIN wallets w1 ON t.wallet_id = w1.id
    LEFT JOIN wallets w2 ON t.to_wallet_id = w2.id
    ${whereClause}
    ORDER BY t.date DESC, t.id DESC
  `;
}

/**
 * Returns D1 statements to apply (+1) or revert (-1) a transaction's wallet impact.
 * A guard ID makes reversals conditional on the transaction still existing.
 * Negative wallet balances are intentionally permitted.
 */
export function buildBalanceStatements(
  db,
  tx,
  direction = 1,
  userId,
  guardTransactionId,
  clientTxId
) {
  const delta = tx.amount * direction;
  const guard = clientTxId
    ? ' AND EXISTS (SELECT 1 FROM transactions WHERE user_id = ? AND client_tx_id = ? AND balance_applied = 0)'
    : guardTransactionId === undefined
      ? ''
      : ' AND EXISTS (SELECT 1 FROM transactions WHERE id = ? AND user_id = ?)';
  const nowIso = new Date().toISOString();
  const stmt = db.prepare(
    `UPDATE wallets SET balance = balance + ?, updated_at = ? WHERE id = ? AND user_id = ?${guard}`
  );
  const bind = (amount, walletId) =>
    clientTxId
      ? stmt.bind(amount, nowIso, walletId, userId, userId, clientTxId)
      : guardTransactionId === undefined
        ? stmt.bind(amount, nowIso, walletId, userId)
        : stmt.bind(amount, nowIso, walletId, userId, guardTransactionId, userId);

  if (tx.type === 'INCOME') {
    return [bind(delta, tx.wallet_id)];
  }
  if (tx.type === 'EXPENSE') {
    return [bind(-delta, tx.wallet_id)];
  }
  if (tx.type === 'TRANSFER') {
    return [bind(-delta, tx.wallet_id), bind(delta, tx.to_wallet_id)];
  }
  return [];
}

function toSafeInt(value) {
  const num = Number(value);
  return Number.isSafeInteger(num) ? num : 0;
}

export async function reconcileUserWallets(db, userId, { forceUpdateTimestamp = false } = {}) {
  const [walletsRes, txRes] = await db.batch([
    db.prepare(
      'SELECT id, name, type, balance, COALESCE(initial_balance, 0) AS initial_balance, COALESCE(is_archived, 0) AS is_archived, updated_at FROM wallets WHERE user_id = ? ORDER BY id ASC'
    ).bind(userId),
    db.prepare(
      'SELECT type, amount, wallet_id, to_wallet_id FROM transactions WHERE user_id = ? AND COALESCE(balance_applied, 1) = 1'
    ).bind(userId),
  ]);

  const walletRows = walletsRes?.results || [];
  if (walletRows.length === 0) {
    return { wallets: [], totalBalance: 0, updatedCount: 0, changes: [] };
  }

  const expectedById = new Map();
  for (const w of walletRows) {
    expectedById.set(w.id, toSafeInt(w.initial_balance));
  }

  for (const tx of txRes?.results || []) {
    const amount = toSafeInt(tx.amount);
    if (amount <= 0) continue;
    const type = typeof tx.type === 'string' ? tx.type.toUpperCase() : '';
    if (type === 'INCOME') {
      if (expectedById.has(tx.wallet_id)) {
        expectedById.set(tx.wallet_id, expectedById.get(tx.wallet_id) + amount);
      }
    } else if (type === 'EXPENSE') {
      if (expectedById.has(tx.wallet_id)) {
        expectedById.set(tx.wallet_id, expectedById.get(tx.wallet_id) - amount);
      }
    } else if (type === 'TRANSFER') {
      if (expectedById.has(tx.wallet_id)) {
        expectedById.set(tx.wallet_id, expectedById.get(tx.wallet_id) - amount);
      }
      if (tx.to_wallet_id !== null && tx.to_wallet_id !== undefined && expectedById.has(tx.to_wallet_id)) {
        expectedById.set(tx.to_wallet_id, expectedById.get(tx.to_wallet_id) + amount);
      }
    }
  }

  const nowIso = new Date().toISOString();
  const statements = [];
  const changes = [];
  const activeWallets = [];

  for (const w of walletRows) {
    const currentBalance = toSafeInt(w.balance);
    const expectedBalance = expectedById.has(w.id) ? Math.round(expectedById.get(w.id)) : currentBalance;
    const safeExpected = Number.isSafeInteger(expectedBalance) ? expectedBalance : currentBalance;
    const changed = safeExpected !== currentBalance;

    if (changed) {
      changes.push({
        id: w.id,
        name: w.name,
        previousBalance: currentBalance,
        balance: safeExpected,
      });
    }

    if (changed || forceUpdateTimestamp) {
      statements.push(
        db.prepare('UPDATE wallets SET balance = ?, updated_at = ? WHERE id = ? AND user_id = ?')
          .bind(safeExpected, nowIso, w.id, userId)
      );
    }

    if (w.is_archived === 0) {
      activeWallets.push({
        id: w.id,
        name: w.name,
        type: w.type,
        balance: safeExpected,
        updated_at: changed || forceUpdateTimestamp ? nowIso : (w.updated_at || null),
      });
    }
  }

  if (statements.length > 0) {
    await db.batch(statements);
  }

  const totalBalance = activeWallets.reduce((sum, w) => sum + w.balance, 0);
  return {
    wallets: activeWallets,
    totalBalance,
    updatedCount: changes.length,
    changes,
    reconciledAt: nowIso,
  };
}

export async function validateAndNormalizeTxPayload(db, body, userId) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Body JSON tidak valid.' };
  }
  if (typeof body.type !== 'string') {
    return { error: 'Tipe transaksi harus INCOME, EXPENSE, atau TRANSFER.' };
  }
  if (
    (body.category !== undefined && typeof body.category !== 'string') ||
    (body.note !== undefined && typeof body.note !== 'string') ||
    (body.date !== undefined && typeof body.date !== 'string')
  ) {
    return { error: 'Kategori, catatan, atau tanggal transaksi tidak valid.' };
  }

  const type = body.type.toUpperCase().trim();
  const amount = Number(body?.amount);
  const walletId = Number(body?.wallet_id);
  const rawToWalletId =
    body?.to_wallet_id !== undefined && body?.to_wallet_id !== null && body?.to_wallet_id !== ''
      ? Number(body.to_wallet_id)
      : null;
  const rawNote = body.note ?? '';
  const note = rawNote.trim();
  const date = body.date && body.date.trim() ? body.date.trim() : new Date().toISOString();
  let category = typeof body.category === 'string' ? body.category.trim().slice(0, 100) : '';

  if (!ALLOWED_TX_TYPES.includes(type)) {
    return { error: 'Tipe transaksi harus INCOME, EXPENSE, atau TRANSFER.' };
  }
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return { error: 'Nominal harus lebih dari 0.' };
  }
  if (!Number.isInteger(walletId)) {
    return { error: 'Dompet asal wajib dipilih.' };
  }
  if (rawNote.length > MAX_TX_NOTE_LENGTH) {
    return { error: `Catatan transaksi maksimal ${MAX_TX_NOTE_LENGTH} karakter.` };
  }
  if (hasNullByte(rawNote) || hasNullByte(category) || hasNullByte(date)) {
    return { error: 'Karakter tidak valid dalam data transaksi.' };
  }

  const walletExists = await db
    .prepare('SELECT id FROM wallets WHERE id = ? AND user_id = ?')
    .bind(walletId, userId)
    .first();
  if (!walletExists) {
    return { error: 'Dompet asal tidak ditemukan.' };
  }

  let toWalletId = null;
  if (type === 'TRANSFER') {
    if (!Number.isInteger(rawToWalletId)) {
      return { error: 'Dompet tujuan wajib dipilih untuk transfer.' };
    }
    if (rawToWalletId === walletId) {
      return { error: 'Dompet asal dan tujuan tidak boleh sama.' };
    }
    const toWalletExists = await db
      .prepare('SELECT id FROM wallets WHERE id = ? AND user_id = ?')
      .bind(rawToWalletId, userId)
      .first();
    if (!toWalletExists) {
      return { error: 'Dompet tujuan tidak ditemukan.' };
    }
    toWalletId = rawToWalletId;
    if (!category) category = 'Transfer';
  } else if (!category) {
    return { error: 'Kategori wajib dipilih.' };
  }

  if (Number.isNaN(Date.parse(date))) {
    return { error: 'Format tanggal tidak valid.' };
  }

  return {
    data: {
      type,
      amount,
      category,
      wallet_id: walletId,
      to_wallet_id: toWalletId,
      note,
      date,
    },
  };
}
