import { readdir } from "node:fs/promises";
import path from "node:path";
import { Button } from "@/components/Button";
import * as s from "./page.css";

const ACRONYMS = new Set(["hr", "erp"]);
const titleCase = (slug: string) =>
  slug
    .split("-")
    .map((w, i) => (ACRONYMS.has(w) ? w.toUpperCase() : w === "and" ? "&" : i === 0 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");

// Lists the domain areas (folders in e2e/features) so the app shell mirrors the specs.
async function featureAreas() {
  "use cache";
  const root = path.join(process.cwd(), "e2e", "features");
  const dirs = (await readdir(root, { withFileTypes: true })).filter((d) => d.isDirectory());
  return Promise.all(
    dirs.map(async (d) => {
      const files = await readdir(path.join(root, d.name));
      return {
        slug: d.name,
        name: titleCase(d.name),
        personas: files.filter((f) => f.endsWith(".feature")).map((f) => f.replace(".feature", "")),
      };
    }),
  ).then((a) => a.sort((x, y) => x.name.localeCompare(y.name)));
}

export default async function Home() {
  const areas = await featureAreas();
  return (
    <main className={s.main}>
      <header className={s.header}>
        <h1 className={s.title}>Wyatt</h1>
        <p className={s.lede}>{areas.length} domain areas specified. Pick one to start building.</p>
        <div className={s.actions}>
          <Button>Primary</Button>
          <Button tone="secondary">Secondary</Button>
          <Button tone="ghost">Ghost</Button>
          <Button tone="danger">Danger</Button>
        </div>
      </header>
      <ul className={s.grid}>
        {areas.map((a) => (
          <li key={a.slug} className={s.card}>
            <h2 className={s.cardTitle}>{a.name}</h2>
            <p className={s.cardMeta}>{a.personas.join(" · ")}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
