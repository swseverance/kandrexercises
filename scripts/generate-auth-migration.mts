/**
 * Prints the SQL that brings a database up to date with the auth schema.
 *
 * Better Auth's own migrate command can't reach D1, so its tables are
 * created through wrangler's migrations instead. This replays the existing
 * migrations into a throwaway SQLite database and prints what's still
 * missing, so it prints nothing when migrations/ is already up to date.
 *
 *   npm run auth:migration > migrations/000N_describe_the_change.sql
 */
import { getMigrations } from 'better-auth/db/migration';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { authOptions } from '../worker/auth-options.ts';

const migrationsDir = join(import.meta.dirname, '../migrations');
const database = new DatabaseSync(':memory:');

for (const file of readdirSync(migrationsDir).sort()) {
  if (file.endsWith('.sql')) {
    database.exec(readFileSync(join(migrationsDir, file), 'utf8'));
  }
}

const { compileMigrations } = await getMigrations({
  ...authOptions({
    BETTER_AUTH_SECRET: 'unused-when-generating-a-schema',
    BETTER_AUTH_URL: 'http://localhost',
  }),
  database,
});

// Nothing to do compiles to a lone ";".
const sql = (await compileMigrations()).trim().replace(/;$/, '');

if (sql) {
  process.stdout.write(`${sql};\n`);
}
