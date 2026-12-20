import path from "node:path";
import os from "node:os";

// Next runs in frontend/ (dev) or frontend/.next/standalone/frontend (local start).
// Docker uses /app/frontend and tests run from backend/.
const cwd = process.cwd();
const root = ["frontend", "backend"].includes(path.basename(cwd)) ? path.dirname(cwd) : cwd;
export const backendDir = path.join(root, "backend");
const localBuild = root.endsWith(path.join(".next", "standalone"));
export const uploadsPath = process.env.VERCEL
  ? path.join(os.tmpdir(), "kraviona-uploads")
  : path.join(localBuild ? path.resolve(root, "../../..", "backend") : backendDir, "uploads");
