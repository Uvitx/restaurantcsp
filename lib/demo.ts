import "server-only";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { seed } from "./content";
const dir = path.join(process.cwd(), ".demo");
let db: DatabaseSync | undefined;
export function demoDb() {
  if (
    process.env.VERCEL ||
    process.env.SUPABASE_URL ||
    (process.env.NODE_ENV === "production" && process.env.LOCAL_DEMO !== "1")
  )
    throw Error("Falta configurar Supabase.");
  if (db) return db;
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  db = new DatabaseSync(path.join(dir, "casino.sqlite"));
  db.exec(
    "PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS docs(key TEXT PRIMARY KEY, draft TEXT, live TEXT); CREATE TABLE IF NOT EXISTS quotes(id TEXT PRIMARY KEY, data TEXT, status TEXT, created TEXT, fingerprint TEXT); CREATE TABLE IF NOT EXISTS members(email TEXT PRIMARY KEY,role TEXT); CREATE TABLE IF NOT EXISTS media(name TEXT PRIMARY KEY, bytes BLOB); CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,email TEXT,expires INTEGER)",
  );
  const insert = db.prepare("INSERT OR IGNORE INTO docs VALUES(?,?,?)");
  for (const [key, value] of Object.entries(seed)) {
    const json = JSON.stringify(value);
    insert.run(key, json, json);
  }
  db.prepare("INSERT OR IGNORE INTO members VALUES(?,?)").run(
    "admin@demo.local",
    "admin",
  );
  return db;
}
export function localSecret() {
  demoDb();
  const file = path.join(dir, "clave-local");
  if (!existsSync(file)) {
    try {
      writeFileSync(file, randomBytes(18).toString("base64url"), {
        mode: 0o600,
        flag: "wx",
      });
    } catch (e) {
      if (!existsSync(file)) throw e;
    }
  }
  return readFileSync(file, "utf8");
}
