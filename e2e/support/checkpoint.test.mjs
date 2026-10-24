import assert from "node:assert/strict";
import { chmod, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createCheckpoint } from "./checkpoint.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const runner = path.join(root, "e2e/support/checkpoint-run.mjs");

async function runCheckpoint({ feature, title, target, pnpmScript }) {
  const scratch = await mkdtemp(path.join(root, "e2e/features/.checkpoint-test-"));
  const tools = await mkdtemp(path.join(os.tmpdir(), "checkpoint-pnpm-"));
  const featurePath = path.join(scratch, "case.feature");
  const executable = path.join(tools, "pnpm");
  await writeFile(featurePath, feature);
  await writeFile(executable, `#!/usr/bin/env node\n${pnpmScript}\n`);
  await chmod(executable, 0o755);
  let evidencePath;
  try {
    const result = await new Promise((resolve) => {
      const child = spawn(process.execPath, [
        runner,
        path.relative(root, featurePath),
        title,
        String(target),
        "ui",
      ], {
        cwd: root,
        env: {
          ...process.env,
          PATH: [tools, path.dirname(process.execPath), "/usr/bin", "/bin"].join(path.delimiter),
        },
        stdio: ["ignore", "pipe", "pipe"],
      });
      let stdout = "";
      child.stdout.setEncoding("utf8").on("data", (chunk) => { stdout += chunk; });
      let stderr = "";
      child.stderr.setEncoding("utf8").on("data", (chunk) => { stderr += chunk; });
      child.once("close", (code) => resolve({ code, stdout, stderr }));
    });
    evidencePath = result.stdout.match(/Checkpoint evidence: (.+)/)?.[1];
    const evidence = evidencePath
      ? JSON.parse(await readFile(path.join(root, evidencePath), "utf8"))
      : undefined;
    return { ...result, evidence };
  } finally {
    if (evidencePath) await rm(path.join(root, evidencePath), { force: true });
    await rm(scratch, { recursive: true, force: true });
    await rm(tools, { recursive: true, force: true });
  }
}

test("checkpoint CLI selects every expanded outline example without matching prefixed scenarios", async () => {
  const source = `@ui
Feature: Selection

  @outline
  Scenario Outline: Process (<item>?)
    Given setup
    When I process <item>
    Then later behavior

    Examples:
      | item  |
      | first |
      | next  |
`;
  const target = source.split("\n").findIndex((line) => line.includes("When I process")) + 1;
  const result = await runCheckpoint({
    feature: source,
    title: "Process (<item>?)",
    target,
    pnpmScript: `
const args = process.argv.slice(2);
if (args.includes("test")) {
  const titles = [
    "e2e/features/generated/app/case.spec.js Selection @ui › Process (<item>?) @outline › Process (first?)",
    "e2e/features/generated/app/case.spec.js Selection @ui › Process (<item>?) @outline › Process (next?)",
    "e2e/features/generated/app/case.spec.js Selection @ui › Process payments",
    "e2e/features/generated/app/case.spec.js Selection @ui › Also Process (<item>?) @outline › Process (first?)",
    "e2e/features/generated/app/case.spec.js Selection @ui › Process (<item>?) @outline › Process (next?) extra",
  ];
  const pattern = args[args.indexOf("--grep") + 1];
  const selected = titles.filter((title) => new RegExp(pattern).test(title));
  console.log(JSON.stringify({ pattern, selected }));
  process.exitCode = selected.length === 2 ? 0 : 1;
}`,
  });
  assert.equal(result.code, 0, `${result.stderr}\n${result.stdout}`);
  const selection = JSON.parse(result.stdout.match(/\{"pattern".+\}/)?.[0] ?? "null");
  assert.deepEqual(selection.selected, [
    "e2e/features/generated/app/case.spec.js Selection @ui › Process (<item>?) @outline › Process (first?)",
    "e2e/features/generated/app/case.spec.js Selection @ui › Process (<item>?) @outline › Process (next?)",
  ]);
  assert.equal(result.evidence.commands[1].phase, "checkpoint");
});

test("checkpoint CLI honors named and comment-formatted Examples titles", async () => {
  const source = `Feature: Named examples

  Scenario Outline: Process <item>
    Given setup
    When I process <item>

    # title-format: Comment <item>
    Examples: Ignored <item>
      | item   |
      | third  |
      | fourth |
    Examples: Action <item>
      | item  |
      | first |
      | next  |
`;
  const target = source.split("\n").findIndex((line) => line.includes("When I process")) + 1;
  const result = await runCheckpoint({
    feature: source,
    title: "Process <item>",
    target,
    pnpmScript: `
const args = process.argv.slice(2);
if (args.includes("bddgen")) {
  const feature = require("node:fs").readFileSync(process.env.WYATT_BDD_CHECKPOINT_FEATURE, "utf8");
  if (!feature.includes("# title-format: Comment <item>")) process.exitCode = 1;
}
if (args.includes("test")) {
  const titles = [
    "e2e/features/generated/app/case.spec.js Named examples › Process <item> › Action first",
    "e2e/features/generated/app/case.spec.js Named examples › Process <item> › Action next",
    "e2e/features/generated/app/case.spec.js Named examples › Process <item> › Process first",
    "e2e/features/generated/app/case.spec.js Named examples › Process <item> › Comment third",
    "e2e/features/generated/app/case.spec.js Named examples › Process <item> › Comment fourth",
  ];
  const pattern = args[args.indexOf("--grep") + 1];
  const selected = titles.filter((title) => new RegExp(pattern).test(title));
  console.log(JSON.stringify({ selected }));
  process.exitCode = selected.length === 4 ? 0 : 1;
}`,
  });
  assert.equal(result.code, 0, `${result.stderr}\n${result.stdout}`);
  const selection = JSON.parse(result.stdout.match(/\{"selected".+\}/)?.[0] ?? "null");
  assert.deepEqual(selection.selected, [
    "e2e/features/generated/app/case.spec.js Named examples › Process <item> › Action first",
    "e2e/features/generated/app/case.spec.js Named examples › Process <item> › Action next",
    "e2e/features/generated/app/case.spec.js Named examples › Process <item> › Comment third",
    "e2e/features/generated/app/case.spec.js Named examples › Process <item> › Comment fourth",
  ]);
});
test("checkpoint original phase isolates a selected duplicate scenario title", async () => {
  const source = `Feature: Duplicate titles
  Background:
    Given shared setup

  Scenario: Same action
    Given first-only setup
    When I act

  Scenario: Same action
    Given second-only setup
    When I act
    Then I finish
`;
  const target = source.split("\n").findIndex((line) => line.includes("Then I finish")) + 1;
  const result = await runCheckpoint({
    feature: source,
    title: "Same action",
    target,
    pnpmScript: `
if (process.argv.includes("bddgen") && process.env.WYATT_BDD_CHECKPOINT_FEATURE.endsWith("original.feature")) {
  const feature = require("node:fs").readFileSync(process.env.WYATT_BDD_CHECKPOINT_FEATURE, "utf8");
  const selectedOnly = feature.includes("second-only setup") && !feature.includes("first-only setup");
  console.log(JSON.stringify({ selectedOnly }));
  process.exitCode = selectedOnly ? 0 : 1;
}`,
  });
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /"selectedOnly":true/);
  assert.equal(result.evidence.verifiesOriginal, true);
  assert.equal(result.evidence.commands[2].phase, "original-scenario");
});
test("checkpoint CLI recognizes a target that ends its Rule before another Rule", async () => {
  const source = `Feature: Rules
  Rule: First
    Scenario: Target
      Given setup
      When target action
  Rule: Second
    Background:
      Given unrelated setup
    Scenario: Other
      Given unrelated step
`;
  const target = source.split("\n").findIndex((line) => line.includes("When target action")) + 1;
  const result = await runCheckpoint({
    feature: source,
    title: "Target",
    target,
    pnpmScript: "",
  });
  assert.equal(result.code, 0, result.stderr);
  assert.equal(result.evidence.verifiesOriginal, true);
  assert.deepEqual(result.evidence.commands.map(({ phase }) => phase), [
    "checkpoint",
    "checkpoint",
    "original-scenario",
    "original-scenario",
  ]);
  assert.deepEqual(
    result.evidence.commands[3].args,
    ["exec", "playwright", "test", "--project=app", "--grep", "(?:(?:^|\\s)Rules(?:\\s+@[^\\s]+)* › First(?:\\s+@[^\\s]+)* › Target(?:\\s+@[^\\s]+)*$)"],
  );
});

test("checkpoint CLI records a later spawn failure with its command and phase", async () => {
  const source = `Feature: Spawn failure
  Scenario: Target
    Given setup
    When target action
`;
  const target = source.split("\n").findIndex((line) => line.includes("When target action")) + 1;
  const result = await runCheckpoint({
    feature: source,
    title: "Target",
    target,
    pnpmScript: `
if (process.argv.includes("bddgen")) {
  require("node:fs").unlinkSync(process.argv[1]);
}`,
  });
  assert.equal(result.evidence.commands[0].exitCode, 0);
  assert.notEqual(result.evidence.exitCode, 0);
  const failed = result.evidence.commands.find(({ exitCode }) => exitCode !== 0);
  assert.equal(failed.phase, "checkpoint");
  assert.deepEqual(
    failed.args,
    ["exec", "playwright", "test", "--project=app", "--grep", "(?:(?:^|\\s)Spawn failure(?:\\s+@[^\\s]+)* › Target(?:\\s+@[^\\s]+)*$)"],
    JSON.stringify(result.evidence.commands),
  );
  assert.match(failed.error, /spawn pnpm ENOENT/);
});
const feature = `@ui\nFeature: Example\n  Background:\n    Given shared setup\n\n  Scenario: First context\n    Given I prepare\n    When I repeat this\n    Then I assert it\n    And later behavior\n\n  Scenario: Second context\n    Given another setup\n    When I repeat this\n    Then another assertion\n`;

test("checkpoint includes setup through the selected repeated step only", () => {
  const checkpoint = createCheckpoint({
    source: feature,
    sourcePath: "e2e/features/example.feature",
    scenarioTitle: "First context",
    targetLine: 8,
  });

  assert.equal(checkpoint.scenarioId, "e2e/features/example.feature#First context@6");
  assert.equal(checkpoint.targetStep, "When I repeat this");
  assert.equal(checkpoint.sourceLocation, "e2e/features/example.feature:8");
  assert.match(checkpoint.feature, /Given shared setup[\s\S]*When I repeat this\n$/);
  assert.doesNotMatch(checkpoint.feature, /Then I assert it|later behavior|Second context/);
});

test("same step text is selected independently in another scenario context", () => {
  const checkpoint = createCheckpoint({
    source: feature,
    sourcePath: "e2e/features/example.feature",
    scenarioTitle: "Second context",
    targetLine: 14,
  });

  assert.equal(checkpoint.scenarioId, "e2e/features/example.feature#Second context@12");
  assert.equal(checkpoint.targetStep, "When I repeat this");
  assert.match(checkpoint.feature, /Given another setup\n    When I repeat this\n$/);
  assert.doesNotMatch(checkpoint.feature, /Scenario: First context|I prepare/);
});


test("scenario outlines retain example rows while stopping at the target step", () => {
  const source = `Feature: Outline\n\n  Scenario Outline: Process <item>\n    Given setup\n    When I process <item>\n    Then later behavior\n\n    Examples:\n      | item  |\n      | first |\n      | next  |\n\n  Scenario: Later scenario\n    Given unrelated setup\n`;
  const checkpoint = createCheckpoint({
    source,
    sourcePath: "e2e/features/outline.feature",
    scenarioTitle: "Process <item>",
    targetLine: 5,
  });

  assert.equal(checkpoint.targetStep, "When I process <item>");
  assert.match(checkpoint.feature, /When I process <item>\n[\s\S]*Examples:[\s\S]*\| next\s+\|\n$/);
  assert.doesNotMatch(checkpoint.feature, /Then later behavior|Later scenario/);
});

test("checkpoint keeps applicable Rule and Background context but excludes prior scenarios", () => {
  const source = `Feature: Rules\n  Background:\n    Given global setup\n\n  Rule: Context\n    Background:\n      Given rule setup\n\n    Scenario: Earlier\n      Given earlier behavior\n\n    @tag\n    Scenario: Target\n      When repeated action\n      Then later behavior\n`;
  const targetLine = source.split("\n").findIndex((line) => line.includes("When repeated action")) + 1;
  const checkpoint = createCheckpoint({
    source,
    sourcePath: "e2e/features/rules.feature",
    scenarioTitle: "Target",
    targetLine,
  });

  assert.match(checkpoint.feature, /Given global setup[\s\S]*Given rule setup[\s\S]*@tag[\s\S]*When repeated action/);
  assert.doesNotMatch(checkpoint.feature, /Scenario: Earlier|earlier behavior|Then later behavior/);
});
test("canonical feature files are read without edits", async () => {
  const sourcePath = "e2e/features/app-shell.feature";
  const before = await readFile(sourcePath, "utf8");
  const checkpoint = createCheckpoint({
    source: before,
    sourcePath,
    scenarioTitle: "Every domain area is listed",
    targetLine: 7,
  });
  assert.equal(checkpoint.source, before);
  assert.match(checkpoint.feature, /Then I see the "Wyatt" heading\n$/);
});
