import Link from "next/link";
import type { ReactNode } from "react";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { Button } from "@wyatt/ui";
import * as s from "../page.css";

const ACRONYMS = new Set(["hr", "erp"]);
const titleCase = (slug: string) =>
  slug
    .split("-")
    .map((word, index) => ACRONYMS.has(word) ? word.toUpperCase() : word === "and" ? "&" : index === 0 ? word[0].toUpperCase() + word.slice(1) : word)
    .join(" ");

async function featureAreas() {
  "use cache";
  const root = path.join(process.cwd(), "../../e2e", "features");
  const dirs = (await readdir(root, { withFileTypes: true })).filter((dir) => dir.isDirectory());
  return Promise.all(
    dirs.map(async (dir) => {
      const files = await readdir(path.join(root, dir.name));
      return {
        slug: dir.name,
        name: titleCase(dir.name),
        personas: files.filter((file) => file.endsWith(".feature")).map((file) => file.replace(".feature", "")),
      };
    }),
  ).then((areas) => areas.sort((left, right) => left.name.localeCompare(right.name)));
}

export async function TrackingCatalog({ children }: { readonly children?: ReactNode }) {
  const areas = await featureAreas();
  return (
    <main className={s.main}>
      <Link className={s.publicHomeLink} href="/">Back to public home</Link>
      <header className={s.header}>
        <h1 className={s.title}>Wyatt</h1>
        {children}
        <p className={s.lede}>{areas.length} domain areas specified. Pick one to start building.</p>
        <div className={s.actions}>
          <Button>Primary</Button>
          <Button tone="secondary">Secondary</Button>
          <Button tone="ghost">Ghost</Button>
          <Button tone="danger">Danger</Button>
        </div>
      </header>
      <ul className={s.grid}>
        {areas.map((area) => (
          <li key={area.slug} className={s.card}>
            <h2 className={s.cardTitle}>{area.name}</h2>
            <p className={s.cardMeta}>{area.personas.join(" · ")}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
