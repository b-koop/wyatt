import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const result = spawnSync('pnpm', ['exec', 'depcruise', '--config', 'tooling/dependency-cruiser.cjs', '--output-type', 'json', 'apps', 'packages'], { encoding: 'utf8', cwd: root, maxBuffer: 32 * 1024 * 1024 });
if (result.error) {
  console.error(`Dependency cruiser failed: ${result.error.message}`);
  process.exit(1);
}
if (result.status !== 0) {
  process.stderr.write(result.stderr);
  process.exit(result.status ?? 1);
}
const graph = JSON.parse(result.stdout);
const normalize = (value) => path.resolve(root, value);
const modules = new Map(graph.modules.map((module) => [normalize(module.source), module]));
const violations = [];
for (const [source, module] of modules) {
  const sourceRelative = path.relative(root, source);
  const moduleMatch = sourceRelative.match(/^packages\/modules\/([^/]+)\//);
  const contractMatch = sourceRelative.match(/^packages\/contracts\/([^/]+)\//);
  for (const dependency of module.dependencies) {
    if (!dependency.resolved) continue;
    const target = path.isAbsolute(dependency.resolved) ? dependency.resolved : normalize(dependency.resolved);
    const targetRelative = path.relative(root, target);
    const targetModule = targetRelative.match(/^packages\/modules\/([^/]+)\//);
    if (moduleMatch && targetModule && moduleMatch[1] !== targetModule[1]) violations.push(`${sourceRelative} imports another module implementation: ${targetRelative}`);
    if (contractMatch && !targetRelative.startsWith(`packages/contracts/${contractMatch[1]}/`)) violations.push(`${sourceRelative} contract leaf imports a dependency: ${targetRelative}`);
  }
}
for (const [source, module] of modules) {
  if (!source.startsWith(path.join(root, 'apps/web/'))) continue;
  const contents = readFileSync(source, 'utf8');
  if (!/^\s*['"]use client['"];?/m.test(contents)) continue;
  const pending = [...module.dependencies];
  const visited = new Set([source]);
  while (pending.length) {
    const dependency = pending.pop();
    if (!dependency.resolved) continue;
    const target = path.isAbsolute(dependency.resolved) ? dependency.resolved : normalize(dependency.resolved);
    if (target.includes(`${path.sep}packages${path.sep}service${path.sep}`) || target.includes(`${path.sep}packages${path.sep}modules${path.sep}`)) {
      violations.push(`${path.relative(root, source)} reaches forbidden ${path.relative(root, target)}`);
      continue;
    }
    if (visited.has(target)) continue;
    visited.add(target);
    const next = modules.get(target);
    if (next) pending.push(...next.dependencies);
  }
}
if (violations.length) {
  console.error(violations.join('\n'));
  process.exit(1);
}
console.log(`✔ no dependency violations found (${graph.modules.length} modules cruised)`);
