// Convention checks Redocly can't express. Runs on the bundled spec (dist/openapi.json).
//   1. Every POST declares the Idempotency-Key header.
//   2. Every x-wyatt-scenarios entry names a real scenario in e2e/features.
//   3. While the API is experimental, every operation carries x-experimental: true (remove when promoting).
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../..");
const featuresDir = path.join(root, "e2e/features");
const spec = JSON.parse(readFileSync(path.join(here, "../dist/openapi.json"), "utf8"));

const scenarios = new Set();
for (const entry of readdirSync(featuresDir, { recursive: true })) {
  const file = String(entry);
  if (!file.endsWith(".feature")) continue;
  for (const line of readFileSync(path.join(featuresDir, file), "utf8").split("\n")) {
    const m = line.match(/^\s*Scenario(?: Outline)?:\s*(.+?)\s*$/);
    if (m) scenarios.add(`${file.split(path.sep).join("/")}: ${m[1]}`);
  }
}

const resolve = (obj) =>
  obj?.$ref ? obj.$ref.replace("#/", "").split("/").reduce((o, k) => o[k], spec) : obj;

const problems = [];
let linked = 0;
for (const [route, item] of Object.entries(spec.paths ?? {})) {
  for (const [method, op] of Object.entries(item)) {
    if (!["get", "post", "put", "patch", "delete"].includes(method)) continue;
    const id = op.operationId ?? `${method.toUpperCase()} ${route}`;
    const params = [...(item.parameters ?? []), ...(op.parameters ?? [])].map(resolve);
    if (method === "post" && !params.some((p) => p.in === "header" && p.name === "Idempotency-Key")) {
      problems.push(`${id}: POST without Idempotency-Key`);
    }
    if (spec["x-experimental"] && op["x-experimental"] !== true) {
      problems.push(`${id}: missing x-experimental while the API is experimental`);
    }
    for (const ref of op["x-wyatt-scenarios"] ?? []) {
      linked++;
      if (!scenarios.has(ref)) problems.push(`${id}: unknown scenario "${ref}"`);
    }
  }
}

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join("\n"));
  process.exit(1);
}
console.log(`✓ conventions ok · ${linked} scenario links resolve against ${scenarios.size} scenarios`);
