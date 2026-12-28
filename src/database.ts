import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const migrationsFolder = join(import.meta.dirname, "..", "migrations");

/** Opens the database and brings it up to date. Use ":memory:" for tests. */
export function openDatabase(file: string): DatabaseSync {
  const db = new DatabaseSync(file);
  migrate(db);
  return db;
}

/** Runs every migration that this database hasn't seen yet, in the order of the file names. */
function migrate(db: DatabaseSync): void {
  db.exec("CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)");
  const done = new Set(
    db
      .prepare("SELECT name FROM migrations")
      .all()
      .map((row) => row.name),
  );

  const files = readdirSync(migrationsFolder)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  const missing = files.filter((file) => !done.has(file));
  for (const file of missing) {
    db.exec("BEGIN");
    try {
      db.exec(readFileSync(join(migrationsFolder, file), "utf8"));
      db.prepare("INSERT INTO migrations (name) VALUES (?)").run(file);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  // Data that a migration deleted can stay in the unused space of the file. VACUUM clears it, and can't run in a
  // transaction, so not in a migration either.
  if (missing.length > 0) db.exec("VACUUM");
}
