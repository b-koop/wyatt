import { spawnSync } from 'node:child_process';

const skipUnitTests = process.argv.includes('--skip-unit-tests');
const checks = [
  ['pnpm', ['lint']],
  ['pnpm', ['--filter', '@wyatt/kernel', 'typecheck']],
  ['pnpm', ['--filter', '@wyatt/db', 'typecheck']],
  ['pnpm', ['exec', 'tsc', '-p', 'packages/platform/auth/tsconfig.json']],
  ['pnpm', ['exec', 'tsc', '-p', 'packages/platform/auth-providers/tsconfig.json']],
  ['pnpm', ['--filter', '@wyatt/auth-adapter-better-auth', 'typecheck']],
  ['pnpm', ['exec', 'tsc', '-p', 'packages/platform/i18n/tsconfig.json']],
  ['pnpm', ['exec', 'tsc', '-p', 'packages/platform/theme-core/tsconfig.json']],
  ['pnpm', ['--filter', '@wyatt/service', 'exec', 'tsc', '-p', 'tsconfig.json']],
  ['pnpm', ['--filter', '@wyatt/procurement', 'typecheck']],
  ['pnpm', ['--filter', '@wyatt/commerce', 'typecheck']],
  ['pnpm', ['--filter', '@wyatt/projects', 'typecheck']],
  ['pnpm', ['--filter', '@wyatt/finance', 'typecheck']],
  ['pnpm', ['--filter', '@wyatt/timekeeping', 'typecheck']],
  ['pnpm', ['--filter', '@wyatt/talent', 'typecheck']],
  ['pnpm', ['--filter', '@wyatt/access', 'typecheck']],
  ['pnpm', ['--filter', '@wyatt/workforce', 'exec', 'tsc', '-p', 'tsconfig.json']],
  ['pnpm', ['--filter', '@wyatt/onboarding', 'exec', 'tsc', '-p', 'tsconfig.json']],
  ['pnpm', ['--filter', '@wyatt/worker', 'exec', 'tsc', '-p', 'tsconfig.json']],
  ['pnpm', ['--filter', '@wyatt/web', 'exec', 'next', 'typegen']],
  ['pnpm', ['--filter', '@wyatt/web', 'exec', 'tsc', '--noEmit']],
  ['node', ['scripts/check-boundaries.mjs']],
  ...(!skipUnitTests ? [['pnpm', ['-r', '--if-present', 'test']]] : []),
  ['pnpm', ['build']],
  ['pnpm', ['api:check']],
];
for (const [command, args] of checks) {
  console.log(`\n> ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, { stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
