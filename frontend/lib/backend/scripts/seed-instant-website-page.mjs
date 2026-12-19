import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import connectDB from "../src/config/db.js";
import { Page } from "../src/models/pages/page.model.js";
import { instantWebsitePageSeed } from "../src/data/seedInstantWebsitePage.js";
import { revalidateFrontend } from "../src/utils/revalidateFrontend.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../../.env.local") });

async function run() {
  await connectDB();

  const existing = await Page.findOne({ slug: instantWebsitePageSeed.slug });
  const doc = await Page.findOneAndUpdate(
    { slug: instantWebsitePageSeed.slug },
    { $set: instantWebsitePageSeed },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  console.log(
    `${existing ? "Updated" : "Created"} page '${doc.slug}' (status=${doc.status}, updatedAt=${doc.updatedAt?.toISOString()})`,
  );

  const reval = await revalidateFrontend({
    paths: [
      `/${doc.slug}`,
      "/sitemap.xml",
      "/sitemap/pages.xml",
      "/llms.txt",
    ],
    tags: ["pages", `page-${doc.slug}`, "sitemap", "llms"],
    revalidateSitemap: true,
  });

  console.log("Revalidation result:", reval);
  process.exit(0);
}

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
