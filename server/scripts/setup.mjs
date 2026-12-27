// Creates server/.env on first run and adds a random JWT_SECRET if it is missing.
// Existing values are never changed.
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

const envPath = fileURLToPath(new URL("../.env", import.meta.url));
const examplePath = fileURLToPath(new URL("../.env.example", import.meta.url));

if (!existsSync(envPath)) {
  copyFileSync(examplePath, envPath);
  console.log("Created server/.env from .env.example");
}

const current = readFileSync(envPath, "utf8");
if (!/^JWT_SECRET=\S+/m.test(current)) {
  const line = `JWT_SECRET=${randomBytes(48).toString("hex")}`;
  const next = /^JWT_SECRET=.*$/m.test(current)
    ? current.replace(/^JWT_SECRET=.*$/m, line)
    : `${current.trimEnd()}\n${line}\n`;
  writeFileSync(envPath, next);
  console.log("Added a random JWT_SECRET to server/.env");
}
