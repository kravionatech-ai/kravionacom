import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

// Keep the backend port out of Next's standalone server process.
process.env.PORT ||= "3000";
const envFile = new URL("../../backend/.env.production", import.meta.url);
if (existsSync(envFile)) loadEnvFile(envFile);

await import("../.next/standalone/frontend/server.js");
