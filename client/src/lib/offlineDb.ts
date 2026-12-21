const DATABASE_NAME = 'kawalduit-offline';
const DATABASE_VERSION = 1;
const CACHE_STORE = 'cache';
const OUTBOX_STORE = 'outbox';

let databasePromise: Promise<IDBDatabase> | undefined;

export type OfflineTransaction = {
  client_tx_id: string;
  username: string;
  payload: Record<string, unknown>;
  queuedAt: number;
  retryStatus: 'queued' | 'syncing' | 'failed';
  attempts: number;
  lastError?: string;
};

export function normalizeAvatarValue(avatar: unknown): string | null {
  return typeof avatar === 'string' ? avatar : null;
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('Penyimpanan offline tidak tersedia di browser ini.'));
  }
  if (databasePromise) return databasePromise;

  databasePromise = new Promise((resolve, reject) => {
    try {
      const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(CACHE_STORE)) {
          database.createObjectStore(CACHE_STORE, { keyPath: 'key' });
        }
        if (!database.objectStoreNames.contains(OUTBOX_STORE)) {
          database.createObjectStore(OUTBOX_STORE, { keyPath: 'client_tx_id' });
        }
      };
      request.onsuccess = () => {
        request.result.onversionchange = () => {
          request.result.close();
          databasePromise = undefined;
        };
        resolve(request.result);
      };
      request.onerror = () => {
        databasePromise = undefined;
        reject(request.error || new Error('Gagal membuka penyimpanan offline.'));
      };
      request.onblocked = () => {
        databasePromise = undefined;
        reject(new Error('Penyimpanan offline sedang digunakan tab lain.'));
      };
    } catch (error) {
      databasePromise = undefined;
      reject(error instanceof Error ? error : new Error('Gagal membuka penyimpanan offline.'));
    }
  });
  return databasePromise;
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Operasi penyimpanan offline gagal.'));
  });
}

export function userCacheKey(namespace: string, username: string, detail = ''): string {
  const user = encodeURIComponent(String(username || '').trim().toLowerCase());
  const suffix = detail ? `:${encodeURIComponent(detail)}` : '';
  return `${namespace}:${user}${suffix}`;
}

export async function readOfflineCache<T>(key: string): Promise<T | undefined> {
  try {
    const database = await openDatabase();
    const transaction = database.transaction(CACHE_STORE, 'readonly');
    const entry = await requestResult<{ key: string; value: T } | undefined>(
      transaction.objectStore(CACHE_STORE).get(key)
    );
    return entry?.value;
  } catch (error) {
    console.warn('Gagal membaca cache offline.', error);
    return undefined;
  }
}

export async function writeOfflineCache<T>(key: string, value: T): Promise<void> {
  try {
    const database = await openDatabase();
    const transaction = database.transaction(CACHE_STORE, 'readwrite');
    transaction.objectStore(CACHE_STORE).put({ key, value, updatedAt: Date.now() });
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () =>
        reject(transaction.error || new Error('Gagal menyimpan cache offline.'));
      transaction.onabort = () =>
        reject(transaction.error || new Error('Penyimpanan cache offline dibatalkan.'));
    });
  } catch (error) {
    console.warn('Gagal memperbarui cache offline.', error);
  }
}

export async function deleteOfflineCache(key: string): Promise<void> {
  try {
    const database = await openDatabase();
    const transaction = database.transaction(CACHE_STORE, 'readwrite');
    transaction.objectStore(CACHE_STORE).delete(key);
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () =>
        reject(transaction.error || new Error('Gagal menghapus cache offline.'));
      transaction.onabort = () =>
        reject(transaction.error || new Error('Penghapusan cache offline dibatalkan.'));
    });
  } catch (error) {
    console.warn('Gagal menghapus cache offline.', error);
  }
}

export async function saveOfflineSessionProfile(profile: Record<string, unknown>): Promise<void> {
  const safeProfile = {
    ...profile,
    avatarUrl: normalizeAvatarValue(profile.avatarUrl),
  };
  const sessionExpiresAt = Number(profile.sessionExpiresAt);
  await writeOfflineCache('session-profile', {
    profile: safeProfile,
    expiresAt: Number.isFinite(sessionExpiresAt)
      ? sessionExpiresAt
      : Date.now() + 43_200_000,
  });
}

export async function writeOfflineAvatarCache(username: string, avatar: unknown): Promise<void> {
  const avatarUrl = normalizeAvatarValue(avatar);
  await writeOfflineCache(userCacheKey('avatar', username), { avatarUrl });

  const cachedSession = await readOfflineCache<{
    profile: Record<string, unknown>;
    expiresAt: number;
  }>('session-profile');
  if (cachedSession) {
    await writeOfflineCache('session-profile', {
      ...cachedSession,
      profile: { ...cachedSession.profile, avatarUrl },
    });
  }
}

export async function readOfflineSessionProfile<T>(): Promise<T | undefined> {
  const cached = await readOfflineCache<{ profile: T; expiresAt: number }>('session-profile');
  if (!cached || cached.expiresAt <= Date.now()) {
    await deleteOfflineCache('session-profile');
    return undefined;
  }
  return cached.profile;
}

export async function clearOfflineSessionProfile(): Promise<void> {
  await deleteOfflineCache('session-profile');
}

export async function enqueueOfflineTransaction(
  transaction: OfflineTransaction
): Promise<void> {
  const database = await openDatabase();
  const storeTransaction = database.transaction(OUTBOX_STORE, 'readwrite');
  const store = storeTransaction.objectStore(OUTBOX_STORE);
  const records = store.getAll();
  records.onsuccess = () => {
    const lastQueuedAt = records.result.reduce(
      (latest, record: OfflineTransaction) => Math.max(latest, record.queuedAt),
      0
    );
    store.put({ ...transaction, queuedAt: Math.max(transaction.queuedAt, lastQueuedAt + 1) });
  };
  await new Promise<void>((resolve, reject) => {
    storeTransaction.oncomplete = () => resolve();
    storeTransaction.onerror = () =>
      reject(storeTransaction.error || new Error('Gagal menyimpan transaksi offline.'));
    storeTransaction.onabort = () =>
      reject(storeTransaction.error || new Error('Penyimpanan transaksi offline dibatalkan.'));
  });
}

export async function listOfflineTransactions(username: string): Promise<OfflineTransaction[]> {
  try {
    const database = await openDatabase();
    const transaction = database.transaction(OUTBOX_STORE, 'readonly');
    const records = await requestResult<OfflineTransaction[]>(
      transaction.objectStore(OUTBOX_STORE).getAll()
    );
    const normalizedUser = String(username || '').trim().toLowerCase();
    return records
      .filter(
        (record) =>
          record &&
          typeof record.username === 'string' &&
          record.username.trim().toLowerCase() === normalizedUser &&
          typeof record.client_tx_id === 'string' &&
          record.payload &&
          typeof record.payload === 'object' &&
          Number.isFinite(record.queuedAt)
      )
      .sort((left, right) => left.queuedAt - right.queuedAt);
  } catch (error) {
    console.warn('Gagal membaca antrean transaksi offline.', error);
    return [];
  }
}

export async function updateOfflineTransaction(
  clientTxId: string,
  updates: Partial<OfflineTransaction>
): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(OUTBOX_STORE, 'readwrite');
  const store = transaction.objectStore(OUTBOX_STORE);
  const request = store.get(clientTxId);
  request.onsuccess = () => {
    if (request.result) store.put({ ...request.result, ...updates });
  };
  await new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error || new Error('Gagal memperbarui antrean sinkronisasi.'));
    transaction.onabort = () =>
      reject(transaction.error || new Error('Pembaruan antrean dibatalkan.'));
  });
}

export async function removeOfflineTransaction(clientTxId: string): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(OUTBOX_STORE, 'readwrite');
  transaction.objectStore(OUTBOX_STORE).delete(clientTxId);
  await new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error || new Error('Gagal menghapus transaksi tersinkron.'));
    transaction.onabort = () =>
      reject(transaction.error || new Error('Penghapusan antrean dibatalkan.'));
  });
}
