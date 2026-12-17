import { readFile } from "node:fs/promises";
import pool from "./db.js";

let client;
try {
  const migrations = ["001_anime_journal.sql", "002_anime_banner.sql", "003_banner_position.sql", "004_anime_mal_id.sql", "005_detail_banner.sql"];
  client = await pool.connect();
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(7219041)");
  for (const file of migrations) {
    await client.query(await readFile(new URL(`./migrations/${file}`, import.meta.url), "utf8"));
  }
  await client.query("COMMIT");
  console.log("Migrasi catatan anime dan banner beranda selesai. Data lama dipertahankan.");
} catch (error) {
  if (client) await client.query("ROLLBACK");
  console.error("Migrasi gagal:", error.message);
  process.exitCode = 1;
} finally {
  client?.release();
  await pool.end();
}
