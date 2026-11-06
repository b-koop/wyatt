import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const envFile = path.join(root, '.env.local');
const example = parseEnv(await readFile(path.join(root, '.env.example'), 'utf8'));
let localText = '';
try {
  localText = await readFile(envFile, 'utf8');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const local = parseEnv(localText);
const env = { ...example, ...local, ...process.env };

if (env.NODE_ENV === 'production') {
  console.error('pnpm dev is for local development and cannot run with NODE_ENV=production');
  process.exit(1);
}

const port = Number(env.PORT);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer from 1 through 65535');
env.BETTER_AUTH_URL ??= `http://auth.${env.WYATT_ORGANIZATION_BASE_DOMAIN}:${port}`;
env.WYATT_WEB_URL ??= env.BETTER_AUTH_URL;
if (env.WORKER_HANDLERS_MODULE === '') throw new Error('WORKER_HANDLERS_MODULE must not be empty');
env.WORKER_HANDLERS_MODULE = path.isAbsolute(env.WORKER_HANDLERS_MODULE ?? '')
  ? env.WORKER_HANDLERS_MODULE
  : path.resolve(root, env.WORKER_HANDLERS_MODULE ?? 'apps/worker/src/handlers.ts');

let secret = env.BETTER_AUTH_SECRET;
if (!secret) {
  secret = randomBytes(32).toString('hex');
  const assignment = /^BETTER_AUTH_SECRET=.*$/m;
  localText = assignment.test(localText)
    ? localText.replace(assignment, `BETTER_AUTH_SECRET=${secret}`)
    : `${localText}${localText && !localText.endsWith('\n') ? '\n' : ''}BETTER_AUTH_SECRET=${secret}\n`;
  await writeFile(envFile, localText, { mode: 0o600 });
  env.BETTER_AUTH_SECRET = secret;
}
if (secret.length < 32) throw new Error('BETTER_AUTH_SECRET must contain at least 32 characters');

const children = new Set();
const processGroups = new Set();
let shuttingDown = false;
let requestedSignal;
let shutdownPromise;
const isUnix = process.platform === 'darwin' || process.platform === 'linux';
function signalGroup(child, signal) {
  try {
    if (isUnix && child.pid) process.kill(-child.pid, signal);
    else if (child.exitCode === null && child.signalCode === null) child.kill(signal);
  } catch (error) {
    if (error.code !== 'ESRCH') console.error(`Unable to signal child: ${error.message}`);
  }
}
function shutdown(signal, exitCode) {
  if (shutdownPromise) return shutdownPromise;
  shuttingDown = true;
  requestedSignal = signal;
  shutdownPromise = (async () => {
    for (const child of children) signalGroup(child, 'SIGTERM');
    await new Promise((resolve) => setTimeout(resolve, 5000));
    if (isUnix) {
      for (const pid of processGroups) {
        try { process.kill(-pid, 'SIGKILL'); }
        catch (error) { if (error.code !== 'ESRCH') console.error(`Unable to kill child group: ${error.message}`); }
      }
    } else {
      for (const child of children) signalGroup(child, 'SIGKILL');
    }
    await Promise.all([...children].map((child) => child.done));
    process.exitCode = exitCode;
  })();
  return shutdownPromise;
}
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => { void shutdown(signal, signal === 'SIGINT' ? 130 : 143); });
}

function run(command, args, childEnv = env) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(command, args, { cwd: root, env: childEnv, stdio: 'inherit', detached: isUnix });
    } catch (error) {
      resolve({ code: 1, error });
      return;
    }
    children.add(child);
    if (isUnix && child.pid) processGroups.add(child.pid);
    child.done = new Promise((done) => {
      let settled = false;
      const finish = (result) => {
        if (settled) return;
        settled = true;
        done(result);
      };
      child.once('error', (error) => finish({ code: 1, error }));
      child.once('close', (code, signal) => finish({ code: code ?? 1, signal }));
    });
    child.done.then((result) => {
      children.delete(child);
      resolve(result);
    });
  });
}

async function stage(label, command, args, childEnv = env) {
  console.log(`Starting ${label}...`);
  const result = await run(command, args, childEnv);
  if (result.error) console.error(`${label} failed to start: ${result.error.message}`);
  if (result.code !== 0) throw new Error(`${label} failed${result.signal ? ` (${result.signal})` : ''}`);
}

try {
  const migrationEnv = { ...env, DATABASE_URL: env.DATABASE_OWNER_URL, DATABASE_OWNER_URL: env.DATABASE_OWNER_URL };
  const runtimeEnv = { ...env, DATABASE_URL: env.DATABASE_APP_URL };
  delete runtimeEnv.DATABASE_OWNER_URL;
  await stage('Docker Compose', 'docker', ['compose', 'up', '-d', '--wait', '--wait-timeout', '60', 'postgres', 'mailpit']);
  await stage('database migrations', 'pnpm', ['db:migrate'], migrationEnv);
  await new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', (error) => reject(error.code === 'EADDRINUSE'
      ? new Error(`Port ${port} is occupied; set PORT to use another port`)
      : error));
    server.listen(port, () => server.close((error) => error ? reject(error) : resolve()));
  });
  const web = run('pnpm', ['--filter', '@wyatt/web', 'dev'], runtimeEnv);
  const worker = run('pnpm', ['--filter', '@wyatt/worker', 'start'], runtimeEnv);
  const runtimeChildren = [...children];
  console.log(`Login: ${env.BETTER_AUTH_URL}`);
  if (env.WYATT_WEB_URL !== env.BETTER_AUTH_URL) console.log(`Web: ${env.WYATT_WEB_URL}`);
  console.log(`Mailpit: ${env.MAILPIT_API_URL}`);
  console.log('Web and worker started.');
  const first = await Promise.race(runtimeChildren.map((child) => child.done));
  if (!shuttingDown) {
    if (first.error) console.error(`Development child failed to start: ${first.error.message}`);
    await shutdown('SIGTERM', 1);
  }
  await Promise.all([web, worker]);
} catch (error) {
  if (children.size) await shutdown(requestedSignal ?? 'SIGTERM', shuttingDown ? (requestedSignal === 'SIGINT' ? 130 : 143) : 1);
  else {
    console.error(error.message);
    process.exitCode = 1;
  }
}
