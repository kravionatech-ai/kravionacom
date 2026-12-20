import { cpSync } from "node:fs";

// Next emits an ESM server.js alongside frontend/package.json ("type": "module").
const output = ".next/standalone/frontend";
cpSync("public", output + "/public", { recursive: true });
cpSync(".next/static", output + "/.next/static", { recursive: true });

cpSync("../backend/public", ".next/standalone/backend/public", { recursive: true });
