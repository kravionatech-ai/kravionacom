import { publicProject } from "@/lib/publicProject.mjs";
import GalleryPage from "@/components/Gallery/GalleryPage";
import {
  absoluteImageUrl,
  defaultRobots,
} from "@/app/seoConfig.js";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import { API_URL } from "@/utils/api";

const canonical = "https://www.kraviona.com/gallery";
const title = "Kraviona Work Gallery & Project Showcase | Kraviona";
const description =
  "Explore Kraviona project showcases covering AI-ready software, Next.js web platforms, automation workflows, and production full-stack engineering.";

export const metadata = {
  title: { absolute: title },
  description,
  keywords: [
    "Kraviona Portfolio",
    "AI Software Engineering Portfolio",
    "Web Development Portfolio India",
    "Next.js App Portfolio",
    "Project Showcase",
    "AI Automation Showcase",
    "Custom Software Projects",
    "Digital Product Engineering",
  ],
  authors: [{ name: "Kraviona Tech", url: "https://www.kraviona.com" }],
  creator: "Kraviona Tech Solutions",
  alternates: { canonical },
  openGraph: {
    title,
    description,
    url: canonical,
    siteName: "Kraviona Tech Solutions",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "/images/studio/gallery.webp",
        width: 1672,
        height: 941,
        alt: "Kraviona Tech Solutions Portfolio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@KravionaTech",
    creator: "@KravionaTech",
    title,
    description,
    images: ["/images/studio/gallery.webp"],
  },
  robots: defaultRobots,
};

export const revalidate = 300;

function extractProjectImage(project) {
  return project?.image || project?.thumbnail || project?.coverImage || null;
}

async function getPublicProjects() {
  try {
    const response = await fetch(`${API_URL}/projects`, {
      next: { revalidate, tags: ["projects"] },
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return [];

    const payload = await response.json();
    return Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload)
        ? payload
        : [];
  } catch {
    return [];
  }
}

const Gallery = async () => {
  const projects = (await getPublicProjects()).map(publicProject);
  const galleryImages = projects
    .map((project) => {
      const url = extractProjectImage(project);
      if (!url) return null;

      const projectName = project.title || project.name || "Kraviona project";
      const serviceType = project.category || project.type || "digital product";

      return {
        "@type": "ImageObject",
        url: absoluteImageUrl(url),
        name: projectName,
        caption: `${projectName} — ${serviceType} project by Kraviona Tech Solutions`,
      };
    })
    .filter(Boolean);
  const imageGallerySchema = galleryImages.length
    ? {
        "@context": "https://schema.org",
        "@type": "ImageGallery",
        "@id": `${canonical}#image-gallery`,
        name: "Kraviona Portfolio & Work Gallery",
        url: canonical,
        image: galleryImages,
      }
    : null;

  return (
    <div>
      <JsonLd
        data={[
          webPageSchema({
            type: "CollectionPage",
            url: canonical,
            name: title,
            description,
          }),
          imageGallerySchema,
          breadcrumbSchema([
            { name: "Home", url: "https://www.kraviona.com" },
            { name: "Gallery", url: canonical },
          ]),
        ].filter(Boolean)}
      />
      <GalleryPage initialProjects={projects} variant="gallery" />
    </div>
  );
};

export default Gallery;
