import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

export const DEV_ENV = path.join(process.cwd(), '.env.development.local');
export const DEV_BACKEND = 'http://localhost:3000/api';
export const DEMO_SELLER_EMAIL = 'demo@example.com';
export const DEMO_SELLER_PASSWORD = 'Demo-Login-2026!';

const has = (text, key, minLength = 1) => {
  const line = text.match(new RegExp(`^${key}=(.*)$`, 'm'));
  return Boolean(line && line[1].trim().length >= minLength);
};

export function ensureDevEnv() {
  if (!fs.existsSync(DEV_ENV)) {
    fs.writeFileSync(
      DEV_ENV,
      `# Local development settings (created by \`npm run dev\`; loaded by \`next dev\`, never by \`next start\`).
AUTH_SESSION_SECRET=${randomBytes(32).toString('hex')}
DEMO_MODE=true
DEV_SEED_EMAIL=${DEMO_SELLER_EMAIL}
DEV_SEED_PASSWORD=${DEMO_SELLER_PASSWORD}
# Base URL of the Bikia backend API (used only when DEMO_MODE=false).
BACKEND_API_URL=${DEV_BACKEND}
NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=false
`,
      { mode: 0o600 },
    );
    return 'created';
  }
  const text = fs.readFileSync(DEV_ENV, 'utf8');
  const missing = [];
  if (!has(text, 'AUTH_SESSION_SECRET', 32)) missing.push(`AUTH_SESSION_SECRET=${randomBytes(32).toString('hex')}`);
  if (!has(text, 'DEMO_MODE')) missing.push('DEMO_MODE=true');
  if (!has(text, 'DEV_SEED_EMAIL')) missing.push(`DEV_SEED_EMAIL=${DEMO_SELLER_EMAIL}`);
  if (!has(text, 'DEV_SEED_PASSWORD')) missing.push(`DEV_SEED_PASSWORD=${DEMO_SELLER_PASSWORD}`);
  if (!has(text, 'BACKEND_API_URL')) missing.push(`BACKEND_API_URL=${DEV_BACKEND}`);
  if (!missing.length) return 'ok';
  fs.appendFileSync(DEV_ENV, `${text.endsWith('\n') ? '' : '\n'}${missing.join('\n')}\n`);
  return 'updated';
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('setup-env.mjs')) {
  console.log(`[setup] .env.development.local: ${ensureDevEnv()}`);
}
