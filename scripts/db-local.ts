/**
 * Runs a real PostgreSQL server for local development without Docker or an install.
 * Usage: npm run db:local   (leave it running; Ctrl+C stops it)
 * Data lives outside the project, because cloud-synced folders can corrupt database files.
 */
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import EmbeddedPostgres from "embedded-postgres";

const port = Number(process.env.LOCAL_DB_PORT ?? 5544);
const databaseDir = process.env.LOCAL_DB_DIR ?? path.join(process.env.LOCALAPPDATA ?? path.join(os.homedir(), ".local", "share"), "markora-bcs", "pgdata");

async function main() {
  const pg = new EmbeddedPostgres({
    databaseDir, port, user: "postgres", password: "postgres", persistent: true,
    initdbFlags: ["--encoding=UTF8", "--locale=C"], onLog: (m) => { if (process.env.DEBUG) console.log(String(m)); }, onError: (e) => console.error("[postgres]", e),
  });
  if (!existsSync(path.join(databaseDir, "PG_VERSION"))) await pg.initialise();
  await pg.start();
  const client = pg.getPgClient();
  await client.connect();
  for (const name of ["markora", "markora_test"]) {
    const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
    if (!rowCount) await pg.createDatabase(name);
  }
  await client.end();
  console.log(`PostgreSQL ready: postgresql://postgres:postgres@localhost:${port}/markora`);
  const stop = async () => { await pg.stop(); process.exit(0); };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

main().catch((e) => { console.error(e); process.exit(1); });
