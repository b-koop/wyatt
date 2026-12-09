import { spawn } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadCheckpoint } from "./checkpoint.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const args = process.argv.slice(2);
if (args[0] === "--") args.shift();
const [sourcePathArg, scenarioTitle, targetLineArg, projectArg] = args;
const project = projectArg === "ui" ? "ui" : projectArg === "service" ? "service" : undefined;
if (!sourcePathArg || !scenarioTitle || !targetLineArg || !project) {
  console.error("Usage: pnpm checkpoint -- <feature-path> <scenario-title> <target-line> <ui|service>");
  process.exit(2);
}

const sourcePath = path.resolve(root, sourcePathArg);
if (!sourcePath.startsWith(`${path.join(root, "e2e/features")}${path.sep}`) || path.extname(sourcePath) !== ".feature") {
  throw new Error("Feature path must select a canonical .feature file under e2e/features/");
}
const targetLine = Number(targetLineArg);
const checkpoint = await loadCheckpoint({ sourcePath, scenarioTitle, targetLine });
const scratch = await mkdtemp(path.join(root, "e2e/features/.checkpoint-"));
const featurePath = path.join(scratch, "checkpoint.feature");
const originalFeaturePath = path.join(scratch, "original.feature");
const relativeSource = path.relative(root, sourcePath).split(path.sep).join("/");
const sourceLines = (await readFile(sourcePath, "utf8")).split(/\r?\n/);
const verifiesOriginal = checkpoint.isFinalStep;
function generatedTestFile(feature, output) {
  const outputDir = path.join(root, output, project);
  return path.join(outputDir, `${feature}.spec.js`);
}
const commands = [
  {
    args: ["bddgen"],
    feature: path.relative(root, featurePath),
    output: path.relative(root, path.join(scratch, "generated", "checkpoint")),
    phase: "checkpoint",
  },
  {
    args: [
      "exec",
      "playwright",
      "test",
      `--project=${project}`,
      generatedTestFile(
        path.relative(root, featurePath),
        path.relative(root, path.join(scratch, "generated", "checkpoint")),
      ),
    ],
    feature: path.relative(root, featurePath),
    output: path.relative(root, path.join(scratch, "generated", "checkpoint")),
    phase: "checkpoint",
  },
  ...(verifiesOriginal ? [
    {
      args: ["bddgen"],
      feature: path.relative(root, originalFeaturePath),
      output: path.relative(root, path.join(scratch, "generated", "original-scenario")),
      phase: "original-scenario",
    },
    {
      args: [
        "exec",
        "playwright",
        "test",
        `--project=${project}`,
        generatedTestFile(
          path.relative(root, originalFeaturePath),
          path.relative(root, path.join(scratch, "generated", "original-scenario")),
        ),
      ],
      feature: path.relative(root, originalFeaturePath),
      output: path.relative(root, path.join(scratch, "generated", "original-scenario")),
      phase: "original-scenario",
    },
  ] : []),
];
const startedAt = new Date().toISOString();
let status = 1;
let output = "";
try {
  await writeFile(featurePath, checkpoint.feature);
  if (verifiesOriginal) await writeFile(originalFeaturePath, checkpoint.originalFeature);
  for (const step of commands) {
    const run = spawn("pnpm", step.args, {
      cwd: root,
      env: {
        ...process.env,
        WYATT_BDD_CHECKPOINT_PROJECT: project,
        WYATT_BDD_CHECKPOINT_FEATURE: step.feature,
        WYATT_BDD_CHECKPOINT_OUTPUT: step.output,
      },
      stdio: ["inherit", "pipe", "pipe"],
    });
    run.stdout.setEncoding("utf8");
    run.stderr.setEncoding("utf8");
    run.stdout.on("data", (chunk) => { output += chunk; process.stdout.write(chunk); });
    run.stderr.on("data", (chunk) => { output += chunk; process.stderr.write(chunk); });
    const result = await new Promise((resolve) => {
      run.once("error", (error) => resolve({ code: 1, error }));
      run.once("close", (code) => resolve({ code: code ?? 1 }));
    });
    status = result.code;
    step.exitCode = status;
    if (result.error) {
      step.error = result.error.message;
      console.error(`Failed to start ${step.phase} command (pnpm ${step.args.join(" ")}): ${result.error.message}`);
    }
    if (status !== 0) break;
  }
} finally {
  const evidenceDir = path.join(root, ".checkpoint-runs");
  await mkdir(evidenceDir, { recursive: true });
  const evidencePath = path.join(evidenceDir, `${Date.now()}-${path.basename(sourcePath, ".feature")}.json`);
  await writeFile(evidencePath, `${JSON.stringify({
    scenarioId: checkpoint.scenarioId,
    scenarioTitle,
    targetStep: checkpoint.targetStep,
    sourceLocation: checkpoint.sourceLocation,
    sourceLine: sourceLines[targetLine - 1],
    sourceFeature: relativeSource,
    commands,
    project: projectArg,
    startedAt,
    verifiesOriginal,
    exitCode: status,
    output,
  }, null, 2)}\n`);
  console.log(`Checkpoint evidence: ${path.relative(root, evidencePath)}`);
  await rm(scratch, { recursive: true, force: true });
}
process.exitCode = status;
