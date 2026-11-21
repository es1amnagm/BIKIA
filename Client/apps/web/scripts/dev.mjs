import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import net from 'node:net';
import fs from 'node:fs';
import { ensureDevEnv, DEV_ENV } from './setup-env.mjs';

const AUTH_PORT = 4100;

function readSeedCredentials() {
  const credentials = {};

  for (const line of fs.readFileSync(DEV_ENV, 'utf8').split('\n')) {
    if (!/^[A-Z_]+=/.test(line)) continue;
    const separatorAt = line.indexOf('=');
    const key = line.slice(0, separatorAt);
    const value = line.slice(separatorAt + 1).trim();
    credentials[key] = value;
  }

  return credentials;
}

function isPortBusy(port) {
  return new Promise((resolve) => {
    const probe = net.createServer();
    probe.once('error', () => resolve(true));
    probe.once('listening', () => probe.close(() => resolve(false)));
    probe.listen(port, '127.0.0.1');
  });
}

function stopChildren(exitCode = 0) {
  for (const child of children) child.kill();
  process.exit(exitCode);
}

if (process.env.NODE_ENV === 'production') {
  console.error('[dev] refusing to start the development backend with NODE_ENV=production.');
  process.exit(1);
}

const envState = ensureDevEnv();

if (envState !== 'ok') {
  const action = envState === 'created' ? 'created' : 'updated (session secret added)';
  console.log(`[dev] .env.development.local ${action}`);
}

const credentials = readSeedCredentials();
const nextBin = createRequire(import.meta.url).resolve('next/dist/bin/next');

if (await isPortBusy(AUTH_PORT)) {
  console.error('[dev] port 4100 is already in use (is another dev backend running?). Stop it, then retry.');
  process.exit(1);
}

const children = [
  spawn(process.execPath, ['scripts/dev-auth-backend.mjs'], {
    stdio: 'inherit',
    env: {
      ...process.env,
      DEV_SEED_EMAIL: credentials.DEV_SEED_EMAIL,
      DEV_SEED_PASSWORD: credentials.DEV_SEED_PASSWORD,
    },
  }),
  spawn(process.execPath, [nextBin, 'dev', ...process.argv.slice(2)], { stdio: 'inherit' }),
];

for (const child of children) child.on('exit', (code) => stopChildren(code ?? 0));

process.on('SIGINT', () => stopChildren());
process.on('SIGTERM', () => stopChildren());
