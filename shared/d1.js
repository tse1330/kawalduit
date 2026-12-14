export const ALLOWED_WALLET_TYPES = ['BANK', 'EWALLET', 'CASH'];
export const ALLOWED_TX_TYPES = ['INCOME', 'EXPENSE', 'TRANSFER'];

let schemaEnsured = false;
let schemaEnsurePromise = null;

export async function hashPin(pin) {
  const data = new TextEncoder().encode(String(pin));
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function tryAddUserIdColumn(db, tableName) {
  try {
    await db
      .prepare(`ALTER TABLE ${tableName} ADD COLUMN user_id TEXT NOT NULL DEFAULT 'niko'`)
      .run();
    return true;
  } catch {
    return false;
  }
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
          created_at TEXT NOT NULL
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

    await tryAddUserIdColumn(db, 'wallets');
    await tryAddUserIdColumn(db, 'transactions');
    const budgetsColumnAdded = await tryAddUserIdColumn(db, 'budgets');
    if (budgetsColumnAdded) {
      await rebuildBudgetsWithUserUnique(db);
    }

    const appPin = env?.APP_PIN ? String(env.APP_PIN) : '';
    if (appPin) {
      const pinHash = await hashPin(appPin);
      await db
        .prepare(
          `INSERT OR IGNORE INTO users (id, username, pin_hash, created_at) VALUES ('niko', 'niko', ?, ?)`
        )
        .bind(pinHash, new Date().toISOString())
        .run();
    }

    const ownerUsername =
      typeof env?.OWNER_USERNAME === 'string' ? env.OWNER_USERNAME.trim() : '';
    if (ownerUsername) {
      await db
        .prepare(`UPDATE users SET username = ? WHERE id = 'niko'`)
        .bind(ownerUsername)
        .run();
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

export function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

export async function parseJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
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
 * Returns prepared D1 statements to apply (+1) or revert (-1) a transaction's wallet impact.
 * Negative wallet balances are intentionally permitted.
 */
export function buildBalanceStatements(db, tx, direction = 1, userId) {
  const delta = tx.amount * direction;
  const stmt = db.prepare('UPDATE wallets SET balance = balance + ? WHERE id = ? AND user_id = ?');

  if (tx.type === 'INCOME') {
    return [stmt.bind(delta, tx.wallet_id, userId)];
  }
  if (tx.type === 'EXPENSE') {
    return [stmt.bind(-delta, tx.wallet_id, userId)];
  }
  if (tx.type === 'TRANSFER') {
    return [stmt.bind(-delta, tx.wallet_id, userId), stmt.bind(delta, tx.to_wallet_id, userId)];
  }
  return [];
}

export async function validateAndNormalizeTxPayload(db, body, userId) {
  const type = typeof body?.type === 'string' ? body.type.toUpperCase().trim() : '';
  const amount = Number(body?.amount);
  const walletId = Number(body?.wallet_id);
  const rawToWalletId =
    body?.to_wallet_id !== undefined && body?.to_wallet_id !== null && body?.to_wallet_id !== ''
      ? Number(body.to_wallet_id)
      : null;
  const note = typeof body?.note === 'string' ? body.note.trim() : '';
  const date = typeof body?.date === 'string' && body.date.trim() ? body.date.trim() : new Date().toISOString();
  let category = typeof body?.category === 'string' ? body.category.trim() : '';

  if (!ALLOWED_TX_TYPES.includes(type)) {
    return { error: 'Tipe transaksi harus INCOME, EXPENSE, atau TRANSFER.' };
  }
  if (!Number.isInteger(amount) || amount <= 0) {
    return { error: 'Nominal harus lebih dari 0.' };
  }
  if (!Number.isInteger(walletId)) {
    return { error: 'Dompet asal wajib dipilih.' };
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
