import { readFile } from "node:fs/promises";
import path from "node:path";

const scenarioHeading = /^\s*Scenario(?: Outline| Template)?:\s*(.*?)\s*(?:#.*)?$/;
const stepLine = /^\s*(?:Given|When|Then|And|But|\*)\s+(.+?)\s*$/;

export function createCheckpoint({ source, sourcePath, scenarioTitle, targetLine }) {
  if (!Number.isSafeInteger(targetLine) || targetLine < 1) {
    throw new Error(`Target line must be a positive integer: ${targetLine}`);
  }
  const lines = source.split(/\r?\n/);
  const target = lines[targetLine - 1];
  const targetMatch = target?.match(stepLine);
  const selectedScenarioIndex = lines.findLastIndex((line, index) =>
    index < targetLine - 1 && scenarioHeading.test(line),
  );
  const selectedTitle = selectedScenarioIndex === -1 ? undefined : lines[selectedScenarioIndex].match(scenarioHeading)?.[1];
  if (selectedTitle !== scenarioTitle) {
    throw new Error(`Scenario not found at target line ${targetLine} in ${sourcePath}: ${scenarioTitle}`);
  }
  const nextScenarioIndex = lines.findIndex((line, index) => index > selectedScenarioIndex && scenarioHeading.test(line));
  if (nextScenarioIndex !== -1 && targetLine - 1 >= nextScenarioIndex) {
    throw new Error(`Target line ${targetLine} is outside scenario: ${scenarioTitle}`);
  }
  const prefix = lines.slice(0, targetLine);
  const isOutline = /^Scenario (?:Outline|Template):/.test(lines[selectedScenarioIndex].trim());
  const scenarioEnd = nextScenarioIndex === -1 ? lines.length : nextScenarioIndex;
  const examplesIndex = isOutline
    ? lines.findIndex((line, index) => index >= targetLine && index < scenarioEnd && /^\s*Examples(?::|\s|$)/.test(line))
    : -1;
  const checkpointLines = examplesIndex === -1
    ? prefix
    : [...prefix, ...lines.slice(examplesIndex, scenarioEnd)];
  if (!prefix.slice(selectedScenarioIndex + 1).some((line) => stepLine.test(line))) {
    throw new Error(`Target step is not in scenario: ${scenarioTitle}`);
  }

  const relativePath = path.isAbsolute(sourcePath) ? path.relative(process.cwd(), sourcePath) : sourcePath;
  const relativeSource = path.normalize(relativePath).split(path.sep).join("/");
  return {
    scenarioId: `${relativeSource}#${scenarioTitle}@${selectedScenarioIndex + 1}`,
    scenarioTitle,
    targetStep: target.trim(),
    sourceLocation: `${relativeSource}:${targetLine}`,
    feature: `${checkpointLines.join("\n").replace(/\n+$/, "")}\n`,
    source,
  };
}

export async function loadCheckpoint({ sourcePath, scenarioTitle, targetLine }) {
  const source = await readFile(sourcePath, "utf8");
  return createCheckpoint({ source, sourcePath, scenarioTitle, targetLine });
}
