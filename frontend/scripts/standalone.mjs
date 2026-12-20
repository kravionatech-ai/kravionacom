import { cpSync, renameSync } from "node:fs";

// Next emits a CommonJS entry for a nested project under our ESM root.
const output = "frontend/.next/standalone/frontend";
renameSync(output + "/server.js", output + "/server.cjs");
cpSync("frontend/public", output + "/public", { recursive: true });
cpSync("frontend/.next/static", output + "/.next/static", { recursive: true });

cpSync("backend/public", "frontend/.next/standalone/backend/public", { recursive: true });
