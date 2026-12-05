import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { connect } from 'node:net';
import { parseEnv } from 'node:util';

const readEnv = (file) => parseEnv(readFileSync(new URL(file, import.meta.url), 'utf8'));
const defaults = readEnv('../.env.example');
let local = {};
try {
  local = readEnv('../.env.local');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const args = process.argv.slice(2);
const port = process.env.WYATT_E2E_UI_PORT ?? '3100';
const authPort = process.env.WYATT_E2E_AUTH_PORT ?? '3101';
const env = { ...defaults, ...local, ...process.env, PORT: port, WYATT_UNIFIED_E2E: 'true' };
env.DATABASE_URL = env.DATABASE_APP_URL;
env.WYATT_E2E_AUTH_URL ??= `http://auth.${env.WYATT_ORGANIZATION_BASE_DOMAIN}:${authPort}`;
env.BETTER_AUTH_URL = env.WYATT_E2E_AUTH_URL;
env.BETTER_AUTH_SECRET ??= randomBytes(32).toString('hex');
env.WYATT_AUTH_DEV_PROVIDER = 'true';
env.WYATT_WEB_URL ??= `http://localhost:${port}`;

function run(command, commandArgs, childEnv = env) {
  const result = spawnSync(command, commandArgs, { env: childEnv, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function reachable(value, defaultPort) {
  const url = new URL(value);
  return new Promise((resolve) => {
    const socket = connect({ host: url.hostname, port: Number(url.port || defaultPort) });
    socket.setTimeout(1500);
    const finish = (result) => { socket.destroy(); resolve(result); };
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
  });
}

try {
  if (!args.some((arg) => ['--list', '--help', '-h'].includes(arg))) {
    const services = [
      { name: 'postgres', endpoints: [
        ['DATABASE_OWNER_URL', 5432], ['DATABASE_APP_URL', 5432],
        ['DATABASE_AUTH_URL', 5432], ['WORKER_DATABASE_URL', 5432],
      ] },
      { name: 'mailpit', endpoints: [['MAILPIT_API_URL', 80], ['WYATT_EMAIL_SMTP_URL', 25]] },
    ];
    const unavailable = async ({ endpoints }) => {
      const checked = await Promise.all(endpoints.map(([key, fallback]) => reachable(env[key], fallback)));
      return endpoints.filter((_, index) => !checked[index]).map(([key]) => key);
    };
    const composeServices = [];
    for (const service of services) {
      const missing = await unavailable(service);
      if (!missing.length) continue;
      if (env.CI || missing.some((key) => env[key] !== defaults[key])) {
        throw new Error(`Cannot reach ${service.name}. Check ${missing.join(', ')}.`);
      }
      composeServices.push(service.name);
    }
    if (composeServices.length) run('docker', ['compose', 'up', '-d', '--wait', ...composeServices]);
    run('pnpm', ['db:migrate'], { ...env, DATABASE_URL: env.DATABASE_OWNER_URL });
  }
  run('pnpm', ['exec', 'bddgen', 'test']);
  run('pnpm', ['exec', 'playwright', 'test', '--retries=0', ...args]);
} catch (error) {
  console.error(`E2E setup failed. ${error.message}`);
  process.exitCode = 1;
}
