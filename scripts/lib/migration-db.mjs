import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { MongoClient } from "mongodb";

function loadEnvironmentFiles() {
  for (const file of [".env.local", ".env"]) {
    const path = resolve(process.cwd(), file);
    if (!existsSync(path)) continue;
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (!match) continue;
      let value = match[2];
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        const quote = value[0];
        value = value.slice(1, -1);
        if (quote === '"') value = value.replace(/\\n/g, "\n").replace(/\\r/g, "\r").replace(/\\"/g, '"').replace(/\\\\/g, "\\");
      } else {
        value = value.replace(/\s+#.*$/, "").trim();
      }
      if (process.env[match[1]] === undefined) process.env[match[1]] = value;
    }
  }
}

export async function connectToDatabase() {
  loadEnvironmentFiles();
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri || uri.includes("YOUR_CLUSTER") || uri.includes("YOUR_USER") || uri.includes("YOUR_PASSWORD")) {
    throw new Error("Set a valid MONGODB_URI in the environment or .env before running a database migration.");
  }

  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 8000,
    connectTimeoutMS: 8000,
  });
  await client.connect();
  return {
    client,
    db: client.db(process.env.MONGODB_DB || "onexnews"),
  };
}

export function isApplyRequested() {
  return process.argv.includes("--apply");
}
