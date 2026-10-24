import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createCheckpoint } from "./checkpoint.mjs";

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
