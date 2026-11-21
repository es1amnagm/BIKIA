import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

export const DEV_ENV = path.join(process.cwd(), '.env.development.local');
export const DEV_BACKEND = 'http://127.0.0.1:4100';

export function ensureDevEnv() {
  if (!fs.existsSync(DEV_ENV)) {
    fs.writeFileSync(DEV_ENV, `# Local development settings (created by \`npm run dev\`; loaded by \`next dev\`, never by \`next start\`).
AUTH_SESSION_SECRET=${randomBytes(32).toString('hex')}
# Local mock auth backend started by \`npm run dev\` (scripts/dev-auth-backend.mjs). In-memory users, no real e-mail.
AUTH_BACKEND_URL=${DEV_BACKEND}/login
AUTH_REGISTER_URL=${DEV_BACKEND}/register
AUTH_PASSWORD_RESET_REQUEST_URL=${DEV_BACKEND}/password-reset/request
AUTH_PASSWORD_RESET_CONFIRM_URL=${DEV_BACKEND}/password-reset/confirm
AUTH_APP_URL=http://localhost:3000
# Demo account seeded into the dev backend on every start (the sign-in form's placeholder account)
DEV_SEED_EMAIL=demo@example.com
DEV_SEED_PASSWORD=Demo-Login-2026!
NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=false
`, { mode: 0o600 });
    return 'created';
  }
  const text = fs.readFileSync(DEV_ENV, 'utf8');
  const secretLine = text.match(/^AUTH_SESSION_SECRET=(.*)$/m);
  if (!secretLine || secretLine[1].trim().length < 32) {
    fs.appendFileSync(DEV_ENV, `${text.endsWith('\n') ? '' : '\n'}AUTH_SESSION_SECRET=${randomBytes(32).toString('hex')}\n`);
    return 'secret-added';
  }
  return 'ok';
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('setup-env.mjs')) {
  console.log(`[setup] .env.development.local: ${ensureDevEnv()}`);
}
