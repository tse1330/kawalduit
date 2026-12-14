export const ALLOWED_WALLET_TYPES = ['BANK', 'EWALLET', 'CASH'];
export const ALLOWED_TX_TYPES = ['INCOME', 'EXPENSE', 'TRANSFER'];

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
export function buildBalanceStatements(db, tx, direction = 1) {
  const delta = tx.amount * direction;
  const stmt = db.prepare('UPDATE wallets SET balance = balance + ? WHERE id = ?');

  if (tx.type === 'INCOME') {
    return [stmt.bind(delta, tx.wallet_id)];
  }
  if (tx.type === 'EXPENSE') {
    return [stmt.bind(-delta, tx.wallet_id)];
  }
  if (tx.type === 'TRANSFER') {
    return [stmt.bind(-delta, tx.wallet_id), stmt.bind(delta, tx.to_wallet_id)];
  }
  return [];
}

export async function validateAndNormalizeTxPayload(db, body) {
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

  const walletExists = await db.prepare('SELECT id FROM wallets WHERE id = ?').bind(walletId).first();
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
    const toWalletExists = await db.prepare('SELECT id FROM wallets WHERE id = ?').bind(rawToWalletId).first();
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
