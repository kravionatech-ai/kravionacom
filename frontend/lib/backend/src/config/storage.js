import path from "node:path";
import os from "node:os";

export const uploadsPath = process.env.VERCEL ? path.join(os.tmpdir(), "kraviona-uploads") : path.resolve("uploads");
