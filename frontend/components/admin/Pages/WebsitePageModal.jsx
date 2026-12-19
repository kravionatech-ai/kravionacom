"use client";

import { useMemo, useState } from "react";
import {
  Code,
  FileText,
  Globe,
  History,
  Layers,
  Loader2,
  Plus,
  SearchCheck,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  Button,
  Field,
  Input,
  Select,
  StatusBadge,
  StickySaveBar,
  Textarea,
} from "@/components/admin/ui";

export const PAGE_TYPES = ["standard", "service", "home", "about", "contact", "legal", "custom"];
const SECTION_TYPES = [
  "richText",
  "hero",
  "features",
  "process",
  "techStack",
  "pricing",
  "portfolio",
  "comparison",
  "stats",
  "story",
  "values",
  "faqs",
  "cta",
  "testimonials",
];

export const asArray = (val) => (Array.isArray(val) ? val : []);

export const freshPage = () => ({
  title: "",
  slug: "",
  pageType: "service",
  status: "published",
  metaTitle: "",
  metaDescription: "",
  h1: "",
  canonical: "",
  ogImage: "/og-web-development.jpg",
  keywords: { primary: "", secondary: [] },
  faqs: [],
  schemaJson: "",
  updatedAt: "",
  hero: {
    badge: "",
    eyebrow: "",
    title: "",
    highlight: "",
    description: "",
    ctaLabel: "",
    ctaHref: "",
    secondaryCtaLabel: "",
    secondaryCtaHref: "",
    bannerImage: "",
  },
  sections: [
    {
      sectionId: "section-1",
      sectionType: "richText",
      title: "",
      subtitle: "",
      directAnswer: "",
      content: "",
      headers: [],
      rows: [],
      items: [],
      order: 0,
      isVisible: true,
    },
  ],
  seo: {
    metaTitle: "",
    metaDescription: "",
    primaryKeyword: "",
    secondaryKeywords: [],
    searchIntent: "Commercial / Informational",
    h1: "",
    canonicalUrl: "",
    robotsMeta: "index, follow",
    noIndex: false,
    ogTitle: "",
    ogDescription: "",
    ogImage: "",
    twitterCard: "summary_large_image",
    twitterTitle: "",
    twitterDescription: "",
    schemaType: "WebPage",
    customSchema: "",
    faqSchema: [],
    breadcrumbSchema: [],
    internalLinks: [],
  },
  revisions: [],
});

export const preparePageForEdit = (page) => {
  const base = freshPage();
  if (!page) return base;
  const canonical = page.canonical || page.seo?.canonicalUrl || "";
  const metaTitle = page.metaTitle || page.seo?.metaTitle || page.title || "";
  const metaDescription = page.metaDescription || page.seo?.metaDescription || "";
  const h1 = page.h1 || page.seo?.h1 || page.hero?.title || page.title || "";
  const ogImage = page.ogImage || page.seo?.ogImage || page.hero?.bannerImage || "/og-web-development.jpg";
  const primary = page.keywords?.primary || page.seo?.primaryKeyword || "";
  const secondary =
    Array.isArray(page.keywords?.secondary) && page.keywords.secondary.length
      ? page.keywords.secondary
      : asArray(page.seo?.secondaryKeywords);
  const faqs = Array.isArray(page.faqs) && page.faqs.length ? page.faqs : asArray(page.seo?.faqSchema);
  const schemaJson = page.schemaJson || page.seo?.customSchema || "";

  return {
    ...base,
    ...page,
    metaTitle,
    metaDescription,
    h1,
    canonical,
    ogImage,
    keywords: { primary, secondary },
    faqs,
    schemaJson,
    hero: { ...base.hero, ...(page.hero || {}) },
    sections: asArray(page.sections).length ? page.sections : base.sections,
    seo: {
      ...base.seo,
      ...(page.seo || {}),
      metaTitle,
      metaDescription,
      h1,
      canonicalUrl: canonical,
      ogImage,
      primaryKeyword: primary,
      secondaryKeywords: secondary,
      faqSchema: faqs,
      customSchema: schemaJson,
    },
  };
};

export const buildAutoSchemaJson = (page) => {
  const slug = page?.slug || "";
  const url =
    page?.canonical ||
    (slug === "home" ? "https://www.kraviona.com" : `https://www.kraviona.com/${slug}`);
  const faqs = asArray(page?.faqs).filter((f) => f.question && f.answer);
  const graph = [
    {
      "@type": "Organization",
      "@id": "https://www.kraviona.com/#org",
      name: "Kraviona Tech Solutions",
      url: "https://www.kraviona.com",
      email: "contact@kraviona.com",
      telephone: "+91 96085 53167",
      address: {
        "@type": "PostalAddress",
        streetAddress: "East Delhi",
        addressLocality: "Delhi",
        addressRegion: "Delhi",
        postalCode: "110092",
        addressCountry: "IN",
      },
    },
    {
      "@type": "LocalBusiness",
      "@id": "https://www.kraviona.com/#localbusiness",
      name: "Kraviona Tech Solutions",
      url: "https://www.kraviona.com",
      telephone: "+91-96085-53167",
      parentOrganization: { "@id": "https://www.kraviona.com/#org" },
    },
    {
      "@type": "Service",
      "@id": `${url}#service`,
      name: page?.title || page?.h1 || "Kraviona Service",
      description: page?.metaDescription || page?.hero?.description || "",
      url,
      provider: { "@id": "https://www.kraviona.com/#org" },
    },
    {
      "@type": "WebPage",
      "@id": `${url}#webpage`,
      url,
      name: page?.metaTitle || page?.title || "",
      description: page?.metaDescription || "",
      dateModified: page?.updatedAt || new Date().toISOString(),
      isPartOf: { "@id": "https://www.kraviona.com/#website" },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://www.kraviona.com" },
        { "@type": "ListItem", position: 2, name: page?.title || slug, item: url },
      ],
    },
  ];
  if (faqs.length) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
  }
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 2);
};
export default function WebsitePageModal({
  initialPage,
  saving,
  onClose,
  onSave,
}) {
  const [editing, setEditing] = useState(initialPage);
  const [snapshot] = useState(() => JSON.stringify(initialPage));
  const [activeTab, setActiveTab] = useState("content");

  const isDirty = useMemo(() => JSON.stringify(editing) !== snapshot, [editing, snapshot]);

  const schemaStatus = useMemo(() => {
    try {
      if (!editing.schemaJson) return { valid: true, label: "Auto-generated on save" };
      JSON.parse(editing.schemaJson);
      return { valid: true, label: "Valid JSON-LD" };
    } catch {
      return { valid: false, label: "Invalid JSON" };
    }
  }, [editing.schemaJson]);

  const tabs = [
    { id: "content", label: "General & Hero", icon: FileText },
    { id: "sections", label: `Sections (${editing.sections?.length || 0})`, icon: Layers },
    { id: "seo", label: "SEO & Schema", icon: SearchCheck },
    { id: "revisions", label: "Revisions", icon: History },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit website page"
      onClick={onClose}
    >
      <div
        className="flex h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-white shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-[#E4E7E5] bg-[#F7F8F7] px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-[15px] font-semibold text-[#17211F]">
                {editing._id ? `Edit: ${editing.title}` : "Create Website Page"}
              </h2>
              <StatusBadge status={editing.status} dot />
            </div>
            <p className="truncate font-mono text-[12px] text-[#5C6865]">
              https://www.kraviona.com{editing.slug === "home" ? "" : `/${editing.slug || "new-page"}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onSave(editing, "draft")}
              disabled={saving}
            >
              Save draft
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => onSave(editing, "published")}
              disabled={saving}
            >
              {saving ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
              <span>Publish &amp; sync</span>
            </Button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-[6px] p-1.5 text-[#5C6865] hover:bg-[#E4E7E5]/60 hover:text-[#17211F]"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex shrink-0 overflow-x-auto border-b border-[#E4E7E5] bg-white px-5">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-[13px] font-medium transition-colors ${
                activeTab === id
                  ? "border-[#0F5E63] text-[#0F5E63]"
                  : "border-transparent text-[#5C6865] hover:text-[#17211F]"
              }`}
            >
              <Icon size={14} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {activeTab === "content" && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Page title" required className="sm:col-span-2">
                  <Input
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    placeholder="e.g., About Kraviona | AI-First Technology Company"
                  />
                </Field>
                <Field label="Slug (URL path)">
                  <Input
                    value={editing.slug}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                    placeholder="e.g., about or home"
                  />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Page type">
                  <Select
                    value={editing.pageType}
                    onChange={(e) => setEditing({ ...editing, pageType: e.target.value })}
                  >
                    {PAGE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Publish status">
                  <Select
                    value={editing.status}
                    onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                  >
                    <option value="published">Published (Visible live)</option>
                    <option value="draft">Draft (Hidden from public)</option>
                  </Select>
                </Field>
              </div>

              <div className="space-y-4 rounded-[8px] border border-[#E4E7E5] bg-[#F7F8F7] p-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#5C6865]">
                  Hero section content
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Hero eyebrow / badge">
                    <Input
                      value={editing.hero?.eyebrow || ""}
                      onChange={(e) =>
                        setEditing({ ...editing, hero: { ...editing.hero, eyebrow: e.target.value } })
                      }
                      placeholder="e.g., Enterprise AI Engineering"
                    />
                  </Field>
                  <Field label="Highlight phrase">
                    <Input
                      value={editing.hero?.highlight || ""}
                      onChange={(e) =>
                        setEditing({ ...editing, hero: { ...editing.hero, highlight: e.target.value } })
                      }
                      placeholder="e.g., That Drive Real Growth"
                    />
                  </Field>
                </div>

                <Field label="Hero main title">
                  <Input
                    value={editing.hero?.title || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, hero: { ...editing.hero, title: e.target.value } })
                    }
                  />
                </Field>

                <Field label="Hero description">
                  <Textarea
                    rows={3}
                    value={editing.hero?.description || ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        hero: { ...editing.hero, description: e.target.value },
                      })
                    }
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Primary CTA label">
                    <Input
                      value={editing.hero?.ctaLabel || ""}
                      onChange={(e) =>
                        setEditing({ ...editing, hero: { ...editing.hero, ctaLabel: e.target.value } })
                      }
                    />
                  </Field>
                  <Field label="Primary CTA link">
                    <Input
                      value={editing.hero?.ctaHref || ""}
                      onChange={(e) =>
                        setEditing({ ...editing, hero: { ...editing.hero, ctaHref: e.target.value } })
                      }
                    />
                  </Field>
                </div>
              </div>
            </div>
          )}

          {activeTab === "sections" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[13px] text-[#5C6865]">
                  Structured content blocks rendered on the public page.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const newSections = [
                      ...(editing.sections || []),
                      {
                        sectionId: `section-${(editing.sections?.length || 0) + 1}`,
                        sectionType: "features",
                        title: "New Section",
                        subtitle: "",
                        content: "",
                        items: [],
                        order: editing.sections?.length || 0,
                        isVisible: true,
                      },
                    ];
                    setEditing({ ...editing, sections: newSections });
                  }}
                >
                  <Plus size={13} />
                  <span>Add section block</span>
                </Button>
              </div>

              {(editing.sections || []).map((sec, sIdx) => (
                <div
                  key={sec.sectionId || sIdx}
                  className="space-y-3 rounded-[8px] border border-[#E4E7E5] bg-[#F7F8F7] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums rounded-[4px] border border-[#E4E7E5] bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-[#5C6865]">
                        #{sIdx + 1}
                      </span>
                      <span className="text-[13px] font-semibold text-[#17211F]">
                        {sec.title || "Untitled block"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Select
                        value={sec.sectionType}
                        onChange={(e) => {
                          const next = editing.sections.map((item, idx) =>
                            idx === sIdx ? { ...item, sectionType: e.target.value } : item,
                          );
                          setEditing({ ...editing, sections: next });
                        }}
                        className="h-8 w-auto text-[12px]"
                      >
                        {SECTION_TYPES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </Select>
                      <button
                        type="button"
                        onClick={() => {
                          const next = editing.sections.filter((_, idx) => idx !== sIdx);
                          setEditing({ ...editing, sections: next });
                        }}
                        className="rounded-[6px] p-1.5 text-[#5C6865] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                        title="Delete block"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      placeholder="Section title"
                      value={sec.title || ""}
                      onChange={(e) => {
                        const next = editing.sections.map((item, idx) =>
                          idx === sIdx ? { ...item, title: e.target.value } : item,
                        );
                        setEditing({ ...editing, sections: next });
                      }}
                    />
                    <Input
                      placeholder="Subtitle / tagline"
                      value={sec.subtitle || ""}
                      onChange={(e) => {
                        const next = editing.sections.map((item, idx) =>
                          idx === sIdx ? { ...item, subtitle: e.target.value } : item,
                        );
                        setEditing({ ...editing, sections: next });
                      }}
                    />
                  </div>

                  <Textarea
                    rows={2}
                    placeholder="Direct 40–60 word AEO answer paragraph..."
                    value={sec.directAnswer || ""}
                    onChange={(e) => {
                      const next = editing.sections.map((item, idx) =>
                        idx === sIdx ? { ...item, directAnswer: e.target.value } : item,
                      );
                      setEditing({ ...editing, sections: next });
                    }}
                  />

                  <Textarea
                    rows={3}
                    placeholder="Body content (HTML or plain text)..."
                    value={sec.content || ""}
                    onChange={(e) => {
                      const next = editing.sections.map((item, idx) =>
                        idx === sIdx ? { ...item, content: e.target.value } : item,
                      );
                      setEditing({ ...editing, sections: next });
                    }}
                  />

                  <div className="space-y-2 rounded-[6px] border border-[#E4E7E5] bg-white p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#5C6865]">
                        Section items ({asArray(sec.items).length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = editing.sections.map((item, idx) =>
                            idx === sIdx
                              ? {
                                  ...item,
                                  items: [
                                    ...asArray(item.items),
                                    {
                                      title: "",
                                      description: "",
                                      timeline: "",
                                      price: "",
                                      badge: "",
                                      link: "",
                                    },
                                  ],
                                }
                              : item,
                          );
                          setEditing({ ...editing, sections: next });
                        }}
                        className="text-[12px] font-medium text-[#0F5E63] hover:underline"
                      >
                        + Add item
                      </button>
                    </div>
                    {asArray(sec.items).map((it, iIdx) => (
                      <div
                        key={iIdx}
                        className="grid gap-2 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-2 sm:grid-cols-6"
                      >
                        <Input
                          placeholder="Title"
                          value={it.title || ""}
                          onChange={(e) => {
                            const next = editing.sections.map((item, idx) =>
                              idx === sIdx
                                ? {
                                    ...item,
                                    items: item.items.map((row, rIdx) =>
                                      rIdx === iIdx ? { ...row, title: e.target.value } : row,
                                    ),
                                  }
                                : item,
                            );
                            setEditing({ ...editing, sections: next });
                          }}
                          className="sm:col-span-2"
                        />
                        <Input
                          placeholder="Timeline / Badge"
                          value={it.timeline || it.badge || ""}
                          onChange={(e) => {
                            const next = editing.sections.map((item, idx) =>
                              idx === sIdx
                                ? {
                                    ...item,
                                    items: item.items.map((row, rIdx) =>
                                      rIdx === iIdx
                                        ? { ...row, timeline: e.target.value, badge: e.target.value }
                                        : row,
                                    ),
                                  }
                                : item,
                            );
                            setEditing({ ...editing, sections: next });
                          }}
                        />
                        <Input
                          placeholder="Price / Link"
                          value={it.price || it.link || ""}
                          onChange={(e) => {
                            const v = e.target.value;
                            const patch =
                              v.startsWith("/") || v.startsWith("http")
                                ? { link: v }
                                : { price: v };
                            const next = editing.sections.map((item, idx) =>
                              idx === sIdx
                                ? {
                                    ...item,
                                    items: item.items.map((row, rIdx) =>
                                      rIdx === iIdx ? { ...row, ...patch } : row,
                                    ),
                                  }
                                : item,
                            );
                            setEditing({ ...editing, sections: next });
                          }}
                        />
                        <Input
                          placeholder="Description"
                          value={it.description || ""}
                          onChange={(e) => {
                            const next = editing.sections.map((item, idx) =>
                              idx === sIdx
                                ? {
                                    ...item,
                                    items: item.items.map((row, rIdx) =>
                                      rIdx === iIdx
                                        ? { ...row, description: e.target.value }
                                        : row,
                                    ),
                                  }
                                : item,
                            );
                            setEditing({ ...editing, sections: next });
                          }}
                          className="sm:col-span-2"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {activeTab === "seo" && (
            <div className="space-y-5">
              <div className="rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-4">
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.06em] text-[#5C6865]">
                  <span>Google SERP preview</span>
                  <span className="tabular-nums">
                    Updated:{" "}
                    {editing.updatedAt
                      ? new Date(editing.updatedAt).toLocaleDateString("en-IN")
                      : "New"}
                  </span>
                </div>
                <p className="truncate font-mono text-[12px] text-[#0F5E63]">
                  {editing.canonical ||
                    `https://www.kraviona.com/${editing.slug || "page-slug"}`}
                </p>
                <p className="mt-0.5 truncate text-[15px] font-semibold text-[#17211F]">
                  {(editing.metaTitle || editing.title || "Page Meta Title").slice(0, 60)}
                </p>
                <p className="mt-0.5 text-[12px] text-[#5C6865]">
                  {(
                    editing.metaDescription ||
                    "Add a meta description (<=155 chars) to preview how search engines display this page."
                  ).slice(0, 155)}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Meta title (<= 60 chars)"
                  hint={`${(editing.metaTitle || "").length}/60`}
                >
                  <Input
                    value={editing.metaTitle || ""}
                    onChange={(e) => {
                      const v = e.target.value;
                      setEditing({
                        ...editing,
                        metaTitle: v,
                        seo: { ...editing.seo, metaTitle: v },
                      });
                    }}
                  />
                </Field>
                <Field label="On-page H1 heading">
                  <Input
                    value={editing.h1 || ""}
                    onChange={(e) => {
                      const v = e.target.value;
                      setEditing({ ...editing, h1: v, seo: { ...editing.seo, h1: v } });
                    }}
                  />
                </Field>
              </div>

              <Field
                label="Meta description (<= 155 chars)"
                hint={`${(editing.metaDescription || "").length}/155`}
              >
                <Textarea
                  rows={2}
                  value={editing.metaDescription || ""}
                  onChange={(e) => {
                    const v = e.target.value;
                    setEditing({
                      ...editing,
                      metaDescription: v,
                      seo: { ...editing.seo, metaDescription: v },
                    });
                  }}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Primary keyword">
                  <Input
                    value={editing.keywords?.primary || ""}
                    onChange={(e) => {
                      const v = e.target.value;
                      setEditing({
                        ...editing,
                        keywords: { ...(editing.keywords || {}), primary: v },
                        seo: { ...editing.seo, primaryKeyword: v },
                      });
                    }}
                  />
                </Field>
                <Field label="Search intent">
                  <Select
                    value={editing.seo?.searchIntent || "Commercial / Informational"}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        seo: { ...editing.seo, searchIntent: e.target.value },
                      })
                    }
                  >
                    <option value="Commercial">Commercial</option>
                    <option value="Transactional">Transactional</option>
                    <option value="Informational">Informational</option>
                    <option value="Navigational">Navigational</option>
                  </Select>
                </Field>
                <Field label="Robots directive">
                  <Select
                    value={editing.seo?.noIndex ? "noindex" : "index"}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        seo: {
                          ...editing.seo,
                          noIndex: e.target.value === "noindex",
                          robotsMeta:
                            e.target.value === "noindex"
                              ? "noindex, nofollow"
                              : "index, follow",
                        },
                      })
                    }
                  >
                    <option value="index">Index &amp; Follow</option>
                    <option value="noindex">Noindex</option>
                  </Select>
                </Field>
              </div>

              <Field label="Secondary keywords (comma-separated)">
                <Input
                  value={asArray(editing.keywords?.secondary).join(", ")}
                  onChange={(e) => {
                    const list = e.target.value
                      .split(",")
                      .map((k) => k.trim())
                      .filter(Boolean);
                    setEditing({
                      ...editing,
                      keywords: { ...(editing.keywords || {}), secondary: list },
                      seo: { ...editing.seo, secondaryKeywords: list },
                    });
                  }}
                />
              </Field>

              <Field label="Canonical URL" hint="Auto-built from slug when blank">
                <Input
                  value={editing.canonical || ""}
                  onChange={(e) => {
                    const v = e.target.value;
                    setEditing({
                      ...editing,
                      canonical: v,
                      seo: { ...editing.seo, canonicalUrl: v },
                    });
                  }}
                />
              </Field>

              <div className="grid gap-4 border-t border-[#E4E7E5] pt-4 sm:grid-cols-2">
                <Field label="Open Graph title">
                  <Input
                    value={editing.seo?.ogTitle || editing.metaTitle || ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        seo: { ...editing.seo, ogTitle: e.target.value },
                      })
                    }
                  />
                </Field>
                <Field label="OG image URL">
                  <Input
                    value={editing.ogImage || ""}
                    onChange={(e) => {
                      const v = e.target.value;
                      setEditing({
                        ...editing,
                        ogImage: v,
                        seo: { ...editing.seo, ogImage: v },
                      });
                    }}
                  />
                </Field>
                <Field label="Open Graph description" className="sm:col-span-2">
                  <Textarea
                    rows={2}
                    value={editing.seo?.ogDescription || editing.metaDescription || ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        seo: { ...editing.seo, ogDescription: e.target.value },
                      })
                    }
                  />
                </Field>
              </div>

              <div className="space-y-3 border-t border-[#E4E7E5] pt-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[13px] font-semibold text-[#17211F]">
                    <Code size={14} className="text-[#0F5E63]" />
                    FAQs (FAQPage schema)
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const newFaqs = [...asArray(editing.faqs), { question: "", answer: "" }];
                      setEditing({
                        ...editing,
                        faqs: newFaqs,
                        seo: { ...editing.seo, faqSchema: newFaqs },
                      });
                    }}
                  >
                    <Plus size={13} />
                    <span>Add FAQ</span>
                  </Button>
                </div>

                {asArray(editing.faqs).map((faq, fIdx) => (
                  <div
                    key={fIdx}
                    className="space-y-2 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-medium text-[#17211F]">
                        Question #{fIdx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = asArray(editing.faqs).filter((_, idx) => idx !== fIdx);
                          setEditing({
                            ...editing,
                            faqs: next,
                            seo: { ...editing.seo, faqSchema: next },
                          });
                        }}
                        className="text-[#5C6865] hover:text-[#B91C1C]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <Input
                      placeholder="Question..."
                      value={faq.question}
                      onChange={(e) => {
                        const next = asArray(editing.faqs).map((item, idx) =>
                          idx === fIdx ? { ...item, question: e.target.value } : item,
                        );
                        setEditing({
                          ...editing,
                          faqs: next,
                          seo: { ...editing.seo, faqSchema: next },
                        });
                      }}
                    />
                    <Textarea
                      rows={2}
                      placeholder="Direct factual answer..."
                      value={faq.answer}
                      onChange={(e) => {
                        const next = asArray(editing.faqs).map((item, idx) =>
                          idx === fIdx ? { ...item, answer: e.target.value } : item,
                        );
                        setEditing({
                          ...editing,
                          faqs: next,
                          seo: { ...editing.seo, faqSchema: next },
                        });
                      }}
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-3 border-t border-[#E4E7E5] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[13px] font-semibold text-[#17211F]">
                    <Sparkles size={14} className="text-[#0F5E63]" />
                    schemaJson (JSON-LD)
                  </span>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      variant={schemaStatus.valid ? "success" : "danger"}
                      label={schemaStatus.label}
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        const generated = buildAutoSchemaJson(editing);
                        setEditing({
                          ...editing,
                          schemaJson: generated,
                          seo: { ...editing.seo, customSchema: generated },
                        });
                      }}
                    >
                      Generate JSON-LD
                    </Button>
                  </div>
                </div>
                <Textarea
                  rows={8}
                  className="font-mono text-[12px]"
                  value={editing.schemaJson || ""}
                  onChange={(e) => {
                    const v = e.target.value;
                    setEditing({
                      ...editing,
                      schemaJson: v,
                      seo: { ...editing.seo, customSchema: v },
                    });
                  }}
                />
              </div>
            </div>
          )}

          {activeTab === "revisions" && (
            <div className="space-y-4">
              <div className="rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-4">
                <p className="flex items-center gap-2 text-[13px] font-semibold text-[#17211F]">
                  <Globe size={15} className="text-[#0F5E63]" />
                  On-demand cache revalidation
                </p>
                <p className="mt-1 text-[12px] text-[#5C6865]">
                  Publishing triggers Next.js cache revalidation for{" "}
                  <code className="rounded bg-white px-1 py-0.5 text-[#0F5E63]">
                    /{editing.slug === "home" ? "" : editing.slug}
                  </code>
                  .
                </p>
              </div>

              {editing.revisions?.length ? (
                <div className="divide-y divide-[#E4E7E5] rounded-[8px] border border-[#E4E7E5] bg-white">
                  {editing.revisions.map((rev, rIdx) => (
                    <div
                      key={rIdx}
                      className="flex items-center justify-between px-4 py-3 text-[13px]"
                    >
                      <div>
                        <p className="font-medium text-[#17211F]">
                          {rev.note || "Content update"}
                        </p>
                        <p className="tabular-nums font-mono text-[11px] text-[#5C6865]">
                          {new Date(rev.timestamp).toLocaleString()}
                        </p>
                      </div>
                      <span className="tabular-nums rounded-[4px] border border-[#E4E7E5] bg-[#F7F8F7] px-2 py-0.5 text-[11px] font-medium text-[#5C6865]">
                        Revision #{editing.revisions.length - rIdx}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] text-[#5C6865]">No revisions recorded yet.</p>
              )}
            </div>
          )}
        </div>

        <StickySaveBar
          dirty={isDirty}
          saving={saving}
          onCancel={() => setEditing(JSON.parse(snapshot))}
          onSave={() => onSave(editing, editing.status || "published")}
          saveLabel="Save & sync"
        />
      </div>
    </div>
  );
}