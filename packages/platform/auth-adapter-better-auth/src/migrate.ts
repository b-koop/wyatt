import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { migrateModule } from "@wyatt/db/migrate";

export async function migrateAuth(connectionString: string): Promise<void> {
  const sql = await readFile(fileURLToPath(new URL("../migrations/0001-auth.sql", import.meta.url)), "utf8");
  await migrateModule(connectionString, "auth", [{ version: "0001-auth", sql }]);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const connectionString = process.env.DATABASE_OWNER_URL;
  if (!connectionString) throw new Error("DATABASE_OWNER_URL is required to migrate auth persistence");
  await migrateAuth(connectionString);
}
