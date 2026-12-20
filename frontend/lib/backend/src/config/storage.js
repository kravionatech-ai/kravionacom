import path from "node:path";
import os from "node:os";

// Local standalone builds run under frontend/.next/standalone/frontend.
const runningFromBuild = process.cwd().endsWith(path.join(".next", "standalone", "frontend"));
export const uploadsPath = process.env.VERCEL
  ? path.join(os.tmpdir(), "kraviona-uploads")
  : path.resolve(runningFromBuild ? "../../.." : ".", "uploads");
