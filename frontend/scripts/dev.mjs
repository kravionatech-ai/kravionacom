import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

// Keep the backend port and Node's env-file flag out of Next's dev workers.
process.env.PORT ||= "3000";
const envFile = new URL("../../backend/.env.local", import.meta.url);
if (existsSync(envFile)) loadEnvFile(envFile);

await import("next/dist/bin/next");
