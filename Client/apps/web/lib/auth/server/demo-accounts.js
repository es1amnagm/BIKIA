import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const STORE_KEY = '__bikiaDemoAccounts';
const DEMO_SELLER_PASSWORD = process.env.DEV_SEED_PASSWORD || 'Demo-Login-2026!';
const DEMO_BUYER_EMAIL = 'buyer@bikia.example';
const DEMO_BUYER_PASSWORD = 'Buyer-Login-2026!';
const RESET_TTL_MS = 60 * 60_000;

function state() {
  globalThis[STORE_KEY] ??= { users: new Map(), resets: new Map() };
  return globalThis[STORE_KEY];
}

function hashPassword(password) {
  return scryptSync(password, 'bikia-demo-account', 64).toString('hex');
}

function passwordMatches(passwordHash, password) {
  const candidate = hashPassword(password);
  return timingSafeEqual(Buffer.from(candidate, 'hex'), Buffer.from(passwordHash, 'hex'));
}

function seedAccounts() {
  const store = state();
  if (store.users.size) return;

  const sellerEmail = (process.env.DEV_SEED_EMAIL || 'demo@example.com').trim().toLowerCase();
  const buyerEmail = DEMO_BUYER_EMAIL.trim().toLowerCase();
  const accounts = [
    {
      id: `dev:${sellerEmail}`,
      email: sellerEmail,
      name: 'Demo Seller',
      companyName: 'Bikia Demo Recycling',
      passwordHash: hashPassword(DEMO_SELLER_PASSWORD),
      role: 'seller',
    },
    {
      id: `demo:${buyerEmail}`,
      email: buyerEmail,
      name: 'Demo Buyer',
      companyName: 'Bikia Demo Buyer',
      passwordHash: hashPassword(DEMO_BUYER_PASSWORD),
      role: 'buyer',
    },
  ];

  for (const account of accounts) store.users.set(account.email, account);
}

function resetHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

export async function loginDemoAccount({ email, password }) {
  seedAccounts();
  const account = state().users.get(String(email).trim().toLowerCase());
  if (!account || !passwordMatches(account.passwordHash, String(password))) {
    return { ok: false, status: 401, error: 'Incorrect email or password.' };
  }
  return { ok: true, subject: account.id };
}

export async function registerDemoAccount(data) {
  seedAccounts();
  const email = String(data.email).trim().toLowerCase();
  const store = state();
  if (store.users.has(email)) {
    return {
      ok: false,
      status: 422,
      error: 'An account with this email already exists. Try signing in instead.',
      fields: { email: 'An account with this email already exists. Try signing in instead.' },
    };
  }

  const account = {
    id: `demo:${email}`,
    email,
    name: `${data.firstName} ${data.lastName}`.trim(),
    companyName: data.companyName,
    passwordHash: hashPassword(data.password),
    role: data.accountType,
  };
  store.users.set(email, account);
  return { ok: true, kind: 'created' };
}

export async function requestDemoPasswordReset(email) {
  seedAccounts();
  const normalizedEmail = String(email).trim().toLowerCase();
  const store = state();
  const account = store.users.get(normalizedEmail);
  if (account) {
    const token = randomBytes(32).toString('base64url');
    store.resets.set(resetHash(token), { email: normalizedEmail, expiresAt: Date.now() + RESET_TTL_MS });
    const baseUrl = process.env.APP_URL || `http://localhost:${process.env.PORT || 3001}`;
    const resetUrl = new URL('/reset-password', baseUrl);
    resetUrl.searchParams.set('token', token);
    console.log(`[demo] Password reset link: ${resetUrl.toString()}`);
  }
  return { ok: true };
}

export async function confirmDemoPasswordReset(token, password) {
  seedAccounts();
  const store = state();
  const key = resetHash(String(token));
  const reset = store.resets.get(key);
  if (!reset || reset.expiresAt <= Date.now()) {
    store.resets.delete(key);
    return {
      ok: false,
      status: 400,
      code: 'INVALID_TOKEN',
      error: 'This reset link is invalid or has expired. Please request a new one.',
    };
  }

  const account = store.users.get(reset.email);
  if (!account) return { ok: false, status: 400, code: 'INVALID_TOKEN', error: 'Invalid reset request.' };
  account.passwordHash = hashPassword(String(password));
  store.resets.delete(key);
  return { ok: true };
}
