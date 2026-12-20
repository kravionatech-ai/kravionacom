import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { backendDir } from "./storage.js";

const candidates =
  process.env.NODE_ENV === "production"
    ? [".env.production", ".env"]
    : [".env.local", ".env"];

for (const filename of candidates) {
  const filePath = path.join(backendDir, filename);
  if (fs.existsSync(filePath)) {
    dotenv.config({ path: filePath, override: false });
  }
}
