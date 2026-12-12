// Central schema definitions for Kraviona.com
import { CONTACT_FAQS } from "./contactFaqs";
import { PUBLIC_CONTACT_EMAIL } from "./publicContact";

export const rootGraphSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://www.kraviona.com/#org",
      name: "Kraviona Tech Solutions",
      url: "https://www.kraviona.com",
      logo: "https://www.kraviona.com/full-logo.webp",
      description:
        "Kraviona is an AI-first technology and digital solutions company engineering intelligent software, autonomous AI agents, SaaS products, and automated digital systems for ambitious businesses globally.",
      telephone: "+91 96085 53167",
      email: PUBLIC_CONTACT_EMAIL,
      address: {
        "@type": "PostalAddress",
        streetAddress: "East Delhi",
        addressLocality: "Delhi",
        addressRegion: "Delhi",
        postalCode: "110092",
        addressCountry: "IN",
      },
      founder: { "@id": "https://www.kraviona.com/authors/amar-kumar#person" },
      sameAs: [
        "https://www.linkedin.com/company/kravionai",
        "https://www.facebook.com/profile.php?id=61570716181916",
        "https://x.com/KravionaTech",
      ],
    },
    {
      "@type": "WebSite",
      "@id": "https://www.kraviona.com/#website",
      url: "https://www.kraviona.com",
      name: "Kraviona Tech Solutions",
      publisher: { "@id": "https://www.kraviona.com/#org" },
    },
    {
      "@type": "Person",
      "@id": "https://www.kraviona.com/authors/amar-kumar#person",
      name: "Amar Kumar",
      url: "https://www.kraviona.com/authors/amar-kumar",
      sameAs: ["https://www.linkedin.com/in/amarkumar96085/"],
    },
  ],
};

export const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://www.kraviona.com/#org",
  name: "Kraviona Tech Solutions",
  url: "https://www.kraviona.com",
  logo: {
    "@type": "ImageObject",
    url: "https://www.kraviona.com/full-logo.webp",
    width: 659,
    height: 226,
  },
  image: "https://www.kraviona.com/opengraph-image",
  description:
    "Kraviona is an AI-first technology and digital solutions company engineering intelligent software, autonomous AI agents, SaaS products, and automated digital systems for ambitious businesses globally.",
  foundingDate: "2022",
  numberOfEmployees: {
    "@type": "QuantitativeValue",
    value: 10,
  },
  address: {
    "@type": "PostalAddress",
    streetAddress: "East Delhi",
    addressLocality: "Delhi",
    addressRegion: "Delhi",
    postalCode: "110092",
    addressCountry: "IN",
  },
  contactPoint: [
    {
      "@type": "ContactPoint",
      telephone: "+91-96085-53167",
      contactType: "customer service",
      availableLanguage: ["English", "Hindi"],
      hoursAvailable: {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
        ],
        opens: "09:00",
        closes: "19:00",
      },
    },
  ],
  email: PUBLIC_CONTACT_EMAIL,
  sameAs: [
    "https://www.linkedin.com/company/kravionai",
    "https://www.facebook.com/profile.php?id=61570716181916",
    "https://x.com/KravionaTech",
  ],
  knowsAbout: [
    "Artificial Intelligence",
    "AI Agent Development",
    "Intelligent Workflow Automation",
    "Custom Software Development",
    "SaaS Product Engineering",
    "Retrieval-Augmented Generation (RAG)",
    "Next.js & React Architecture",
    "Technical SEO & Generative Engine Optimization (GEO)",
    "Node.js & Python Systems",
    "Database & Vector Storage Architecture",
  ],
};

export const localBusinessSchema = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": "https://www.kraviona.com/#localbusiness",
  name: "Kraviona Tech Solutions",
  image: "https://www.kraviona.com/opengraph-image",
  url: "https://www.kraviona.com",
  telephone: "+91-96085-53167",
  email: PUBLIC_CONTACT_EMAIL,
  priceRange: "₹₹",
  parentOrganization: { "@id": "https://www.kraviona.com/#org" },
  address: {
    "@type": "PostalAddress",
    streetAddress: "East Delhi",
    addressLocality: "Delhi",
    addressRegion: "Delhi",
    postalCode: "110092",
    addressCountry: "IN",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: 28.6139,
    longitude: 77.209,
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
      ],
      opens: "09:00",
      closes: "19:00",
    },
  ],
  areaServed: [
    "Delhi NCR",
    "Delhi",
    "Noida",
    "Gurugram",
    "Greater Noida",
    "India",
  ],
  hasMap: "https://maps.google.com/?q=East+Delhi+110092",
};

export const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://www.kraviona.com/#website",
  url: "https://www.kraviona.com",
  name: "Kraviona Tech Solutions",
  description: "AI-First Technology & Digital Solutions Company — Custom Software, Autonomous AI Agents, SaaS MVPs, and Technical SEO.",
  inLanguage: "en-IN",
  publisher: {
    "@id": "https://www.kraviona.com/#org",
  },
};

export const personSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": "https://www.kraviona.com/about#founder",
  name: "Amar Kumar",
  jobTitle: "Founder & Lead Systems Engineer",
  worksFor: {
    "@id": "https://www.kraviona.com/#org",
  },
  url: "https://www.kraviona.com/authors/amar-kumar",
  sameAs: [
    "https://www.linkedin.com/in/amarkumar96085/",
  ],
  knowsAbout: [
    "AI Systems Architecture",
    "Autonomous AI Agents",
    "Next.js & React Engineering",
    "Generative Engine Optimization (GEO)",
    "Full-Stack Software Development",
  ],
};

export const contactFaqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: CONTACT_FAQS.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: faq.answer,
    },
  })),
};

export function serviceSchema(params: {
  name: string;
  description: string;
  url: string;
  price?: string;
  serviceType?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${params.url}#service`,
    name: params.name,
    description: params.description,
    url: params.url,
    provider: {
      "@id": "https://www.kraviona.com/#org",
    },
    serviceType: params.serviceType || params.name,
    areaServed: [
      {
        "@type": "AdministrativeArea",
        name: "Delhi NCR",
        description: "Delhi, Noida, Gurugram, Greater Noida, and Ghaziabad",
      },
      {
        "@type": "Country",
        name: "India",
      },
      {
        "@type": "City",
        name: "Bengaluru",
      },
      {
        "@type": "City",
        name: "Mumbai",
      },
      {
        "@type": "City",
        name: "Hyderabad",
      },
      {
        "@type": "City",
        name: "Pune",
      },
      {
        "@type": "City",
        name: "Chennai",
      },
      {
        "@type": "Country",
        name: "United States",
      },
      {
        "@type": "Country",
        name: "United Kingdom",
      },
      {
        "@type": "Country",
        name: "United Arab Emirates",
      },
      {
        "@type": "Country",
        name: "Australia",
      },
    ],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: params.name,
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      ...(params.price && {
        priceSpecification: {
          "@type": "PriceSpecification",
          priceCurrency: "INR",
          description: params.price,
        },
      }),
    },
  };
}

export function breadcrumbSchema(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function webPageSchema(params: {
  type?: string;
  url: string;
  name: string;
  description: string;
  datePublished?: string;
  dateModified?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": params.type || "WebPage",
    "@id": `${params.url}#webpage`,
    url: params.url,
    name: params.name,
    description: params.description,
    isPartOf: { "@id": "https://www.kraviona.com/#website" },
    about: { "@id": "https://www.kraviona.com/#org" },
    primaryImageOfPage: {
      "@type": "ImageObject",
      url: "https://www.kraviona.com/og-image.jpg",
      width: 1200,
      height: 630,
    },
    ...(params.datePublished && { datePublished: params.datePublished }),
    ...(params.dateModified && { dateModified: params.dateModified }),
  };
}

export function faqSchema(
  items: Array<{ question?: string; answer?: string }> = [],
) {
  const mainEntity = items
    .filter((item) => item.question && item.answer)
    .map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    }));

  if (!mainEntity.length) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity,
  };
}
