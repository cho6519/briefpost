import Database from "better-sqlite3";
import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";

const isServerless =
  process.env.VERCEL === "1" ||
  Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);
const seedDbPath = path.join(process.cwd(), "data", "news-p0.db");
const tempDbDir = isServerless
  ? "/tmp"
  : path.join(os.tmpdir(), `briefpost-${process.pid}`);

if (!fs.existsSync(seedDbPath)) {
  throw new Error("Required read-only content seed is missing: data/news-p0.db");
}

if (!fs.existsSync(tempDbDir)) {
  fs.mkdirSync(tempDbDir, { recursive: true });
}

// Include the immutable seed hash in the temp filename so a warm runtime cannot
// accidentally reuse a database copied from an older deployment.
const seedHash = crypto
  .createHash("sha256")
  .update(fs.readFileSync(seedDbPath))
  .digest("hex")
  .slice(0, 16);
const runtimeDbPath = path.join(tempDbDir, `briefpost-${seedHash}.db`);

if (!fs.existsSync(runtimeDbPath)) {
  fs.copyFileSync(seedDbPath, runtimeDbPath);
}

declare global {
  var __dbInstance: Database.Database | undefined;
}

function createDb(): Database.Database {
  // The packaged P0 seed is never opened for writing. All mutations fail closed.
  return new Database(runtimeDbPath, { readonly: true, fileMustExist: true });
}

export function getDatabase(): Database.Database {
  if (!global.__dbInstance) {
    global.__dbInstance = createDb();
  }
  return global.__dbInstance;
}

export default getDatabase();
