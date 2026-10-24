import { readFile } from "node:fs/promises";
import path from "node:path";
import { generateMessages } from "@cucumber/gherkin";

const sourceType = "text/x.cucumber.gherkin+plain";
const stepLine = /^\s*(?:Given|When|Then|And|But|\*)\s+(.+?)\s*$/;

function nodeOf(child) {
  return child.background ?? child.scenario ?? child.rule;
}

function nodeStart(node) {
  return Math.min(node.location.line, ...(node.tags ?? []).map((tag) => tag.location.line));
}
function stepEndLine(step) {
  if (step.dataTable) return step.dataTable.rows.at(-1).location.line;
  if (step.docString) {
    return step.docString.location.line + step.docString.content.split("\n").length + 1;
  }
  return step.location.line;
}

function matchingScenarios(feature) {
  const matches = [];
  for (const [featureIndex, child] of feature.children.entries()) {
    if (child.scenario) {
      matches.push({ scenario: child.scenario, parent: feature, featureIndex });
    }
    if (child.rule) {
      for (const [ruleIndex, ruleChild] of child.rule.children.entries()) {
        if (ruleChild.scenario) {
          matches.push({
            scenario: ruleChild.scenario,
            parent: child.rule,
            featureIndex,
            ruleIndex,
          });
        }
      }
    }
  }
  return matches;
}

function parseFeature(source, sourcePath) {
  let id = 0;
  const envelopes = generateMessages(source, sourcePath, sourceType, {
    includeGherkinDocument: true,
    newId: () => `${id++}`,
  });
  const parseError = envelopes.find((envelope) => envelope.parseError)?.parseError;
  if (parseError) {
    throw new Error(`Invalid Gherkin in ${sourcePath}:${parseError.source.location.line}: ${parseError.message}`);
  }
  const document = envelopes.find((envelope) => envelope.gherkinDocument)?.gherkinDocument;
  if (!document?.feature) throw new Error(`No Gherkin Feature found in ${sourcePath}`);
  return document.feature;
}

function backgroundSegment(lines, background, followingNode) {
  const start = background.location.line;
  const end = followingNode ? nodeStart(followingNode) : lines.length + 1;
  return lines.slice(start - 1, end - 1).join("\n");
}

function sourceSegments(lines, feature, selected) {
  const segments = [];
  const selectedFeatureChild = feature.children[selected.featureIndex];
  const firstFeatureChild = feature.children[0];
  const headerEnd = firstFeatureChild ? nodeStart(nodeOf(firstFeatureChild)) : lines.length + 1;
  segments.push(lines.slice(0, headerEnd - 1).join("\n"));

  for (let index = 0; index < selected.featureIndex; index += 1) {
    const child = feature.children[index];
    if (child.background) {
      segments.push(backgroundSegment(lines, child.background, feature.children[index + 1] && nodeOf(feature.children[index + 1])));
    }
  }

  if (selectedFeatureChild.rule) {
    const rule = selectedFeatureChild.rule;
    const ruleStart = nodeStart(rule);
    const firstRuleChild = rule.children[0];
    const ruleHeaderEnd = firstRuleChild ? nodeStart(nodeOf(firstRuleChild)) : selected.scenario.location.line;
    segments.push(lines.slice(ruleStart - 1, ruleHeaderEnd - 1).join("\n"));
    for (let index = 0; index < selected.ruleIndex; index += 1) {
      const child = rule.children[index];
      if (child.background) {
        segments.push(backgroundSegment(lines, child.background, rule.children[index + 1] && nodeOf(rule.children[index + 1])));
      }
    }
  }

  const scenario = selected.scenario;
  const scenarioStart = nodeStart(scenario);
  const targetStep = scenario.steps.find((step) => step.location.line === selected.targetLine);
  const scenarioBodyEnd = stepEndLine(targetStep);
  segments.push(lines.slice(scenarioStart - 1, scenarioBodyEnd).join("\n"));

  if (scenario.examples.length) {
    const examplesStart = Math.min(...scenario.examples.map(nodeStart));
    const siblingIndex = selected.parent === feature ? selected.featureIndex : selected.ruleIndex;
    const nextScenario = selected.parent.children
      .slice(siblingIndex + 1)
      .find((child) => child.scenario || child.rule);
    const nextOuterChild = selected.parent === feature
      ? undefined
      : feature.children[selected.featureIndex + 1];
    const examplesEnd = nextScenario
      ? nodeStart(nodeOf(nextScenario))
      : nextOuterChild
        ? nodeStart(nodeOf(nextOuterChild))
        : lines.length + 1;
    segments.push(lines.slice(examplesStart - 1, examplesEnd - 1).join("\n"));
  }
  return segments.filter(Boolean).join("\n\n");
}

export function createCheckpoint({ source, sourcePath, scenarioTitle, targetLine }) {
  if (!Number.isSafeInteger(targetLine) || targetLine < 1) {
    throw new Error(`Target line must be a positive integer: ${targetLine}`);
  }
  const lines = source.split(/\r?\n/);
  const target = lines[targetLine - 1];
  const targetMatch = target?.match(stepLine);
  if (!targetMatch) {
    throw new Error(`Target line ${targetLine} is not a Gherkin step in ${sourcePath}`);
  }
  const feature = parseFeature(source, sourcePath);
  const selected = matchingScenarios(feature).find(({ scenario }) =>
    scenario.name === scenarioTitle && scenario.steps.some((step) => step.location.line === targetLine),
  );
  if (!selected) {
    throw new Error(`Scenario not found at target line ${targetLine} in ${sourcePath}: ${scenarioTitle}`);
  }
  const relativePath = path.isAbsolute(sourcePath) ? path.relative(process.cwd(), sourcePath) : sourcePath;
  const relativeSource = path.normalize(relativePath).split(path.sep).join("/");
  const scenarioTitles = selected.scenario.examples.flatMap((examples) => {
    const headers = examples.tableHeader.cells.map((cell) => cell.value);
    return examples.tableBody.map((row) => {
      const values = new Map(headers.map((header, index) => [header, row.cells[index].value]));
      const expandedName = selected.scenario.name.replace(/<([^>]+)>/g, (placeholder, header) =>
        values.has(header) ? values.get(header) : placeholder,
      );
      return `${selected.scenario.keyword}: ${expandedName}`;
    });
  });
  if (scenarioTitles.length === 0) {
    scenarioTitles.push(`${selected.scenario.keyword}: ${selected.scenario.name}`);
  }
  const targetStep = selected.scenario.steps.find((step) => step.location.line === targetLine);
  return {
    scenarioId: `${relativeSource}#${scenarioTitle}@${selected.scenario.location.line}`,
    scenarioTitle,
    targetStep: target.trim(),
    isFinalStep: selected.scenario.steps.at(-1) === targetStep,
    scenarioTitles,
    sourceLocation: `${relativeSource}:${targetLine}`,
    feature: `${sourceSegments(lines, feature, { ...selected, targetLine }).trimEnd()}\n`,
    source,
  };
}

export async function loadCheckpoint({ sourcePath, scenarioTitle, targetLine }) {
  const source = await readFile(sourcePath, "utf8");
  return createCheckpoint({ source, sourcePath, scenarioTitle, targetLine });
}
