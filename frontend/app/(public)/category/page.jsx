import CategoryDiscovery from "@/components/Blog/CategoryDiscovery";
import { defaultRobots } from "@/app/seoConfig.js";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import { API_URL } from "@/utils/api";

const canonical = "https://www.kraviona.com/category";
const title = "Kraviona Blog Categories & Topic Hubs | Kraviona";
const description =
  "Browse Kraviona blog categories for practical guides on MERN stack development, technical SEO, AI automation, UI/UX, cloud, and digital growth.";

export const revalidate = 3600;

async function getInitialCategories() {
  try {
    const response = await fetch(`${API_URL}/categories`, {
      next: { revalidate: 3600, tags: ["categories", "posts"] },
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return [];
    const json = await response.json();
    const list = Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json?.categories)
        ? json.categories
        : Array.isArray(json)
          ? json
          : [];
    return list
      .filter((cat) => cat?.slug && cat?.name)
      .map((cat) => ({
        _id: cat._id || cat.slug,
        name: cat.name,
        slug: cat.slug,
        count: cat.postCount || 0,
        link: `/category/${cat.slug}`,
        description: cat.description || "",
      }));
  } catch {
    return [];
  }
}

export const metadata = {
  title: { absolute: title },
  description,
  keywords: [
    "Blog Categories",
    "Web Development Articles",
    "Digital Marketing Category",
    "UI UX Design Blogs",
    "AI Technology Articles",
    "Cloud Computing Guides",
    "Kraviona Blog Topics",
  ],
  authors: [{ name: "Kraviona Team", url: "https://www.kraviona.com" }],
  creator: "Kraviona Tech Solutions",
  alternates: { canonical },
  openGraph: {
    title: "Blog Categories | Kraviona",
    description:
      "Explore all blog categories on Kraviona — web development, UI/UX, digital marketing, AI, and more.",
    url: canonical,
    siteName: "Kraviona Tech Solutions",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "/images/office/home-hero.webp",
        width: 1672,
        height: 941,
        alt: "Kraviona Blog Categories",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@KravionaTech",
    creator: "@KravionaTech",
    title: "Blog Categories | Kraviona",
    description:
      "Browse Kraviona blog categories for practical guides on MERN stack development, technical SEO, AI automation, UI/UX, cloud, and digital growth.",
    images: ["/images/office/home-hero.webp"],
  },
  robots: defaultRobots,
};

const Category = async () => {
  const initialCategories = await getInitialCategories();

  return (
    <div className="mt-16">
      <JsonLd
        data={[
          webPageSchema({
            type: "CollectionPage",
            url: canonical,
            name: title,
            description,
          }),
          breadcrumbSchema([
            { name: "Home", url: "https://www.kraviona.com" },
            { name: "Categories", url: canonical },
          ]),
        ]}
      />
      <CategoryDiscovery initialCategories={initialCategories} />
    </div>
  );
};

export default Category;
