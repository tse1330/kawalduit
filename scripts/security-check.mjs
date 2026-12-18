import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const results = [];

async function source(relativePath) {
  return readFile(path.join(root, relativePath), 'utf8');
}

function check(name, passed, detail, severity = 'LOW') {
  results.push({ name, passed, detail, severity });
  const status = passed ? 'PASS' : `FAIL [${severity}]`;
  console.log(`${status} ${name}${passed || !detail ? '' : ` — ${detail}`}`);
}

function countMatches(text, regex) {
  return text.match(regex)?.length ?? 0;
}

async function importRoute(relativePath) {
  return import(pathToFileURL(path.join(root, relativePath)).href);
}

async function collectSourceFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectSourceFiles(fullPath)));
    } else if (/\.(?:js|jsx|mjs|ts|tsx)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

const wallets = await source('functions/api/wallets.js');
const walletItem = await source('functions/api/wallets/[id].js');
const transactions = await source('functions/api/transactions/index.js');
const transactionItem = await source('functions/api/transactions/[id].js');
const budgets = await source('functions/api/budgets.js');
const summary = await source('functions/api/summary.js');
const register = await source('functions/api/auth/register.js');
const resetPin = await source('functions/api/auth/reset-pin.js');
const avatar = await source('functions/api/user/avatar.js');
const pinValidation = await source('shared/pinValidation.js');
const d1Source = await source('shared/d1.js');
const clientApi = await source('client/src/lib/api.js');

check(
  'Wallet reads and writes are scoped to the current user',
  /FROM wallets WHERE user_id = \?/.test(wallets) &&
    /INSERT INTO wallets \(user_id,/.test(wallets) &&
    /WHERE id = \? AND user_id = \?/.test(wallets) &&
    /WHERE id = \? AND user_id = \?/.test(walletItem) &&
    /DELETE FROM wallets WHERE id = \? AND user_id = \?/.test(walletItem) &&
    /UPDATE wallets SET is_archived = 1 WHERE id = \? AND user_id = \?/.test(walletItem),
  'Expected user_id predicates/bindings are missing.',
  'HIGH',
);

check(
  'Transaction reads and creates are scoped to the current user',
  /conditions = \['t\.user_id = \?'\]/.test(transactions) &&
    /const params = \[userId\]/.test(transactions) &&
    /INSERT INTO transactions \(user_id,/.test(transactions) &&
    /validateAndNormalizeTxPayload\(env\.DB, body, userId\)/.test(transactions) &&
    /WHERE id = \? AND user_id = \?/.test(d1Source),
  'Expected owner scoping or wallet ownership validation is missing.',
  'HIGH',
);

check(
  'Budget reads and mutations are scoped to the current user',
  countMatches(budgets, /user_id\s*=\s*\?/g) >= 5 &&
    countMatches(budgets, /\.bind\([^)]*userId/g) >= 5,
  'Expected user_id predicates/bindings are missing.',
  'HIGH',
);

check(
  'Summary aggregates are scoped to the current user',
  countMatches(summary, /user_id\s*=\s*\?/g) >= 4 &&
    countMatches(summary, /\.bind\(userId/g) >= 4,
  'One or more summary queries may not be user-scoped.',
  'HIGH',
);

const transactionRoute = await importRoute('functions/api/transactions/index.js');
const transactionItemRoute = await importRoute('functions/api/transactions/[id].js');
for (const [routeName, route] of [
  ['transaction collection', transactionRoute],
  ['transaction item', transactionItemRoute],
]) {
  for (const method of ['onRequestPut', 'onRequestPatch', 'onRequestDelete']) {
    const response = await route[method]();
    check(
      `${routeName} ${method.replace('onRequest', '')} is blocked`,
      response.status === 403,
      `Expected 403, received ${response.status}.`,
      'HIGH',
    );
  }
}

const adminEndpoints = [
  ['functions/api/admin/overview.js', 'onRequestGet'],
  ['functions/api/admin/reset-user-pin.js', 'onRequestPost'],
];
for (const [relativePath, method] of adminEndpoints) {
  const module = await importRoute(relativePath);
  const response = await module[method]({ data: { user: { isOwner: false } } });
  check(
    `${relativePath} rejects a non-owner`,
    response.status === 403,
    `Expected 403, received ${response.status}.`,
    'HIGH',
  );
}

const d1 = await importRoute('shared/d1.js');
const invalidAmounts = [-1, 0, 'NaN', 1.5];
for (const amount of invalidAmounts) {
  const result = await d1.validateAndNormalizeTxPayload(
    {},
    { type: 'EXPENSE', amount, category: 'Test', wallet_id: 1 },
    'security-check-user',
  );
  check(
    `Transaction amount ${JSON.stringify(amount)} is rejected`,
    Boolean(result.error),
    'Expected the transaction validator to reject this amount.',
    'MEDIUM',
  );
}

const budgetRoute = await importRoute('functions/api/budgets.js');
for (const monthlyLimit of invalidAmounts) {
  const response = await budgetRoute.onRequestPost({
    request: new Request('https://example.test/api/budgets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: 'Test', monthly_limit: monthlyLimit }),
    }),
    env: { DB: {} },
    data: { user: { id: 'security-check-user' } },
  });
  check(
    `Budget amount ${JSON.stringify(monthlyLimit)} is rejected`,
    response.status === 400,
    `Expected 400, received ${response.status}.`,
    'MEDIUM',
  );
}

const username = await importRoute('shared/pinValidation.js');
check(
  'Username length is constrained to 3–20 characters',
  username.USERNAME_REGEX.test('user_123') &&
    !username.USERNAME_REGEX.test('ab') &&
    !username.USERNAME_REGEX.test('u'.repeat(21)),
  'Username constraints do not match the expected bounds.',
  'MEDIUM',
);

const walletLookupDb = {
  prepare() {
    return {
      bind() {
        return { first: async () => ({ id: 1 }) };
      },
    };
  },
};
const oversizedNote = await d1.validateAndNormalizeTxPayload(
  walletLookupDb,
  {
    type: 'EXPENSE',
    amount: 100,
    category: 'Test',
    wallet_id: 1,
    note: `${' '.repeat(1_000)}x`,
  },
  'security-check-user',
);
check(
  'Transaction note length is capped at 500 characters',
  Boolean(oversizedNote.error) || oversizedNote.data?.note.length <= 500,
  'A 2,000-character note was accepted without a length cap.',
  'LOW',
);

const avatarRoute = await importRoute('functions/api/user/avatar.js');
const avatarDb = {
  prepare() {
    const statement = {
      bind() {
        return statement;
      },
      async run() {
        return { success: true };
      },
    };
    return statement;
  },
};
const avatarResponse = await avatarRoute.onRequestPost({
  request: new Request('https://example.test/api/user/avatar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      avatarUrl: `data:image/png;base64,${'A'.repeat(40_001)}`,
    }),
  }),
  env: { DB: avatarDb },
  data: { user: { id: 'security-check-user' } },
});
check(
  'Avatar data field has a size limit',
  avatarResponse.status === 400,
  `Expected oversized avatar data to return 400, received ${avatarResponse.status}.`,
  'LOW',
);

const largeBodyResponse = await avatarRoute.onRequestPost({
  request: new Request('https://example.test/api/user/avatar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      avatarUrl: null,
      extra: 'x'.repeat(1_000_000),
    }),
  }),
  env: { DB: avatarDb },
  data: { user: { id: 'security-check-user' } },
});
check(
  'Avatar endpoint rejects oversized request bodies before parsing',
  largeBodyResponse.status === 400 || largeBodyResponse.status === 413,
  `A 1 MB JSON body was accepted with HTTP ${largeBodyResponse.status}.`,
  'LOW',
);

check(
  'Registration applies rate limiting',
  register.includes('checkRateLimit') &&
    register.includes('recordAuthFailure') &&
    /reg:\$\{ip\}/.test(register),
  'Registration rate-limit checks were not found.',
  'MEDIUM',
);

check(
  'Registration creates a session and returns its token',
  /INSERT INTO sessions \(token, user_id, expires_at, created_at\)/.test(register) &&
    /\btoken,\s*user:\s*\{/.test(register),
  'Expected registration to persist a session and return the token.',
  'MEDIUM',
);

const registrationBatches = [];
const registrationDb = {
  prepare(sql) {
    const statement = {
      sql,
      bind() {
        return this;
      },
      async first() {
        return null;
      },
      async run() {
        return { meta: { last_row_id: 1, changes: 1 } };
      },
    };
    return statement;
  },
  async batch(statements) {
    registrationBatches.push(statements);
    return [];
  },
};
const registrationRoute = await importRoute('functions/api/auth/register.js');
const registrationResponse = await registrationRoute.onRequestPost({
  request: new Request('https://example.test/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'security_check', pin: '739251' }),
  }),
  env: { DB: registrationDb, REGISTRATION_MODE: 'public' },
});
const registrationBody = await registrationResponse.json();
const accountBatch = registrationBatches.at(-1) || [];
check(
  'Registration returns a token and batches its session row with account creation',
  registrationResponse.status === 201 &&
    typeof registrationBody.token === 'string' &&
    Boolean(registrationBody.token) &&
    accountBatch.some((statement) => statement.sql.includes('INSERT INTO sessions')),
  `Expected HTTP 201, a token, and a session insert; received HTTP ${registrationResponse.status}.`,
  'MEDIUM',
);

check(
  'Client stores the registration session without logging in twice',
  /setAuthSession\(createdUsername, data\.token\)/.test(clientApi) &&
    !/await verifyCredentials\(createdUsername, pin\)/.test(clientApi),
  'Expected the client to store the registration token directly.',
  'MEDIUM',
);

const authFailureStart = d1Source.indexOf('export async function recordAuthFailure');
const authFailureEnd = d1Source.indexOf('export async function clearAuthFailures');
const authFailureFunction = d1Source.slice(authFailureStart, authFailureEnd);
check(
  'Authentication failure counters increment atomically',
  /ON CONFLICT\(key\) DO UPDATE[\s\S]*RETURNING failures, locked_until/.test(
    authFailureFunction,
  ),
  'Expected the counter update to use an atomic upsert.',
  'HIGH',
);

check(
  'PIN reset resists distributed recovery-code guessing',
  /reset-account:\$\{username\}/.test(resetPin) &&
    /reset-ip:\$\{ip\}:\$\{username\}/.test(resetPin) &&
    /if \(user\.id === 'niko'\)[\s\S]*?authorized = Boolean\(appPin && code === appPin\);\s*\} else \{[\s\S]*?authorized = Boolean\(code && recoveryCheck\.valid\);/.test(
      resetPin,
    ),
  'Expected an account-wide lockout and APP_PIN restricted to the owner account.',
  'HIGH',
);

const pinOne = await d1.hashPin('security-check-pin');
const pinTwo = await d1.hashPin('security-check-pin');
const currentPinVerification = await d1.verifyPinHash('security-check-pin', pinOne);
const kdfIterations = Number(
  d1Source.match(/const PBKDF2_ITERATIONS = ([\d_]+);/)?.[1]?.replaceAll('_', ''),
);
const maxKdfIterations = Number(
  d1Source.match(/const MAX_PBKDF2_ITERATIONS = ([\d_]+);/)?.[1]?.replaceAll('_', ''),
);
check(
  'PIN hashing uses a salted KDF capped at 100,000 iterations',
  pinOne !== pinTwo &&
    currentPinVerification.valid &&
    !currentPinVerification.needsRehash &&
    /\b(?:scrypt|pbkdf2|argon2|bcrypt)\b/i.test(d1Source) &&
    kdfIterations === 100_000 &&
    maxKdfIterations === 100_000 &&
    pinOne.startsWith('pbkdf2-sha256$100000$'),
  'Expected both configured limits and the generated hash to use 100,000 iterations.',
  'MEDIUM',
);
const overLimitVerification = await d1.verifyPinHash(
  'security-check-pin',
  `pbkdf2-sha256$100001$${'00'.repeat(16)}$${'00'.repeat(32)}`,
);
check(
  'PIN verifier rejects hashes above the Web Crypto iteration limit',
  !overLimitVerification.valid && !overLimitVerification.needsRehash,
  'A hash above the configured iteration ceiling was accepted.',
  'MEDIUM',
);

const legacyPin = 'legacy-pin-1234';
const legacyDigest = new Uint8Array(
  await crypto.subtle.digest('SHA-256', new TextEncoder().encode(legacyPin)),
);
const legacyHash = Array.from(legacyDigest, (byte) => byte.toString(16).padStart(2, '0')).join('');
const legacyVerification = await d1.verifyPinHash(legacyPin, legacyHash);
check(
  'Legacy SHA-256 PIN hashes remain verifiable and request migration',
  legacyVerification.valid && legacyVerification.needsRehash,
  'Legacy hash verification did not request a rehash.',
  'HIGH',
);

const wrongLegacyVerification = await d1.verifyPinHash('wrong-pin', legacyHash);
check(
  'Legacy SHA-256 PIN verification rejects an incorrect PIN',
  !wrongLegacyVerification.valid,
  'An incorrect PIN matched a legacy hash.',
  'HIGH',
);

let migratedPinHash = null;
let sessionCreated = false;
const legacyUser = {
  id: 'legacy-user',
  username: 'legacy-user',
  pin_hash: legacyHash,
  avatar_url: null,
};
const loginDb = {
  prepare(sql) {
    const statement = {
      sql,
      values: [],
      bind(...values) {
        this.values = values;
        return this;
      },
      async first() {
        if (this.sql.includes('FROM auth_attempts')) return null;
        if (this.sql.includes('FROM users WHERE LOWER(username) = ?')) return legacyUser;
        throw new Error(`Unexpected login query: ${this.sql}`);
      },
      async run() {
        if (this.sql.startsWith('UPDATE users SET pin_hash = ?')) {
          migratedPinHash = this.values[0];
        }
        if (this.sql.startsWith('INSERT INTO sessions')) sessionCreated = true;
        return { meta: { changes: 1 } };
      },
    };
    return statement;
  },
};
const loginRoute = await importRoute('functions/api/auth/login.js');
const loginResponse = await loginRoute.onRequestPost({
  request: new Request('https://example.test/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: legacyUser.username, pin: legacyPin }),
  }),
  env: { DB: loginDb },
});
const migratedVerification = migratedPinHash
  ? await d1.verifyPinHash(legacyPin, migratedPinHash)
  : { valid: false, needsRehash: false };
check(
  'Successful login migrates a legacy SHA-256 hash to the new format',
  loginResponse.status === 200 &&
    sessionCreated &&
    migratedVerification.valid &&
    !migratedVerification.needsRehash,
  `Expected HTTP 200 and a migrated hash, received HTTP ${loginResponse.status}.`,
  'HIGH',
);

const apiFiles = await collectSourceFiles(path.join(root, 'functions/api'));
const apiSources = await Promise.all(apiFiles.map((file) => readFile(file, 'utf8')));
const exposesPasswordHashes = apiSources.some((text) =>
  /\b(?:pin_hash|recovery_hash)\s*:/.test(text),
);
check(
  'API response objects do not expose stored password hashes',
  !exposesPasswordHashes,
  'A response object directly includes a stored hash field.',
  'HIGH',
);

const expectedRecoveryResponseFiles = new Set(
  [
    'functions/api/auth/register.js',
    'functions/api/auth/reset-pin.js',
    'functions/api/admin/reset-user-pin.js',
  ].map((file) => path.resolve(root, file)),
);
const actualRecoveryResponseFiles = new Set(
  apiFiles.filter((file, index) => /\b(?:recoveryCode|newRecoveryCode)\s*[,}]/.test(apiSources[index])),
);
check(
  'One-time recovery credentials are returned only by setup/reset endpoints',
  actualRecoveryResponseFiles.size === expectedRecoveryResponseFiles.size &&
    [...actualRecoveryResponseFiles].every((file) => expectedRecoveryResponseFiles.has(file)),
  'Unexpected recovery-code response found outside the intentional setup/reset flows.',
  'LOW',
);

const clientFiles = await collectSourceFiles(path.join(root, 'client/src'));
const unsafeHtmlSinks = [];
for (const file of clientFiles) {
  const text = await readFile(file, 'utf8');
  if (
    /dangerouslySetInnerHTML|\.innerHTML\s*=|\.outerHTML\s*=|insertAdjacentHTML|document\.write\s*\(|\beval\s*\(/.test(
      text,
    )
  ) {
    unsafeHtmlSinks.push(path.relative(root, file));
  }
}
check(
  'Client source has no direct unsafe HTML execution sinks',
  unsafeHtmlSinks.length === 0,
  unsafeHtmlSinks.join(', '),
  'HIGH',
);

const failures = results.filter((result) => !result.passed);
const passed = results.length - failures.length;
console.log(`\nSecurity checks: ${passed} passed, ${failures.length} failed.`);
if (failures.length > 0) {
  process.exitCode = 1;
}
