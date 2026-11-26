import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { ensureDevEnv } from './setup-env.mjs';

const DEFAULT_PORT = '3001';

if (process.env.NODE_ENV === 'production') {
  console.error('[dev] refusing to run the development server with NODE_ENV=production.');
  process.exit(1);
}

const envState = ensureDevEnv();

if (envState !== 'ok') console.log(`[dev] .env.development.local ${envState}`);

const nextBin = createRequire(import.meta.url).resolve('next/dist/bin/next');
const args = process.argv.slice(2);
const hasPort = args.some((arg) => arg === '-p' || arg === '--port' || arg.startsWith('--port='));
const portArgs = hasPort ? [] : ['-p', process.env.PORT || DEFAULT_PORT];

console.log('[dev] Expecting the Bikia backend API at BACKEND_API_URL (default http://localhost:3000/api).');

const child = spawn(process.execPath, [nextBin, 'dev', ...portArgs, ...args], { stdio: 'inherit' });

child.on('exit', (code) => process.exit(code ?? 0));

process.on('SIGINT', () => child.kill());
process.on('SIGTERM', () => child.kill());
