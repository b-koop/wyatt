import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const requireFromBdd = createRequire(require.resolve('playwright-bdd'));
const { CucumberExpression, ParameterTypeRegistry } = requireFromBdd('@cucumber/cucumber-expressions');

const placeholderFile = 'e2e/steps/service/needs-implementation.steps.ts';
const source = ts.createSourceFile(placeholderFile, readFileSync(placeholderFile, 'utf8'), ts.ScriptTarget.Latest, true);
const registry = new ParameterTypeRegistry();
const isImplementationStub = statement => {
  if (!ts.isExpressionStatement(statement) || !ts.isCallExpression(statement.expression)) return false;
  const callback = statement.expression.arguments.at(-1);
  if (!callback || !ts.isArrowFunction(callback) || !ts.isBlock(callback.body) || callback.body.statements.length !== 1) return false;
  const [body] = callback.body.statements;
  if (!ts.isThrowStatement(body) || !ts.isNewExpression(body.expression)
      || !ts.isIdentifier(body.expression.expression) || body.expression.expression.text !== 'Error') return false;
  const [message] = body.expression.arguments ?? [];
  return !!message && ts.isStringLiteral(message) && message.text === 'Needs implementation';
};
const placeholders = source.statements.filter(isImplementationStub).map(statement => {
  const call = statement.expression;
  if (!call.arguments[0] || !ts.isStringLiteralLike(call.arguments[0])) {
    throw new Error(`Expected a literal step expression in ${placeholderFile}`);
  }
  return new CucumberExpression(call.arguments[0].text, registry);
});
if (!placeholders.length) throw new Error(`No implementation stubs found in ${placeholderFile}`);

const generated = '.features-gen/service';
const files = readdirSync(generated, { recursive: true }).filter(file => file.endsWith('.spec.js')).sort();
const runnable = [];
const pending = [];
const skippedDrafts = [];
const unexpectedSkips = [];

for (const file of files) {
  const spec = path.join(generated, file);
  const data = readFileSync(spec, 'utf8').split('// bdd-data-start')[1]?.split('// bdd-data-end')[0];
  if (!data) throw new Error(`Missing generated BDD data in ${spec}`);
  for (const row of data.split('\n').map(line => line.trim()).filter(line => line.startsWith('{'))) {
    const scenario = JSON.parse(row.replace(/,$/, ''));
    const selector = `${spec}:${scenario.pwTestLine}`;
    const hasPlaceholder = scenario.steps.some(step => {
      const label = step.textWithKeyword.trim();
      return placeholders.some(expression => expression.match(label.slice(label.indexOf(' ') + 1)));
    });
    if (hasPlaceholder) pending.push(selector);
    else if (!scenario.skipped) runnable.push(selector);
    else if (scenario.tags.includes('@draft')) skippedDrafts.push(selector);
    else unexpectedSkips.push(selector);
  }
}

console.log(`Service scenarios: ${runnable.length} runnable, ${pending.length} with placeholder steps, ${skippedDrafts.length} drafts with missing steps.`);
if (unexpectedSkips.length) {
  console.error('Non-draft scenarios unexpectedly skipped during generation:');
  console.error(unexpectedSkips.join('\n'));
  process.exit(1);
}
if (!runnable.length) throw new Error('BDD generation produced no runnable service scenarios');

const requestedReport = process.env.PLAYWRIGHT_JSON_OUTPUT_FILE;
const reportDir = requestedReport ? undefined : mkdtempSync(path.join(tmpdir(), 'wyatt-service-e2e-'));
const reportFile = requestedReport ?? path.join(reportDir, 'results.json');
try {
  const result = spawnSync('pnpm', [
    'exec', 'playwright', 'test', '--project=service', '--retries=0', '--reporter=list,html,json', ...runnable,
  ], {
    env: { ...process.env, PLAYWRIGHT_JSON_OUTPUT_FILE: reportFile },
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
  if (result.status === 0) {
    const { stats } = JSON.parse(readFileSync(reportFile, 'utf8'));
    if (stats.expected !== runnable.length || stats.skipped || stats.flaky || stats.unexpected) {
      throw new Error(`Expected all ${runnable.length} selected service scenarios to pass. Playwright stats: ${JSON.stringify(stats)}`);
    }
  }
} finally {
  if (reportDir) rmSync(reportDir, { recursive: true, force: true });
}
