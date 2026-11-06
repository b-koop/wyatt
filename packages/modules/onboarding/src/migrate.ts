import { fileURLToPath } from 'node:url';
import { migrateModule } from '@wyatt/db/migrate';
import { onboardingMigrations } from './migrations.js';
import { workforceMigrations } from '@wyatt/workforce/migrations';

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is required');
  await migrateModule(connectionString, 'workforce', workforceMigrations);
  await migrateModule(connectionString, 'onboarding', onboardingMigrations);
}
