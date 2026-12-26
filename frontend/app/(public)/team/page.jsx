import StudioArt from "@/components/Common/StudioArt";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Code2,
  Github,
  Globe,
  Linkedin,
  Mail,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";

import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import {
  absoluteImageUrl,
  buildMetadata,
  DEFAULT_OG_IMAGE,
} from "@/app/seoConfig.js";
import { API_URL } from "@/utils/api";

export const revalidate = 3600;

const fallbackMembers = [{ name: "Amar Kumar", slug: "amar-kumar", avatar: "/amar.jpeg" }];

const pillars = [
  {
    title: "Full-Stack & AI Systems",
    description:
      "We design and ship production MERN platforms, Next.js web apps, custom APIs, and practical AI workflow automations.",
    icon: Code2,
  },
  {
    title: "Technical SEO & Performance",
    description:
      "Every build prioritizes clean schema markup, Core Web Vitals, crawl efficiency, and AI search visibility.",
    icon: Search,
  },
  {
    title: "Project planning",
    description:
      "Agree on the scope, dependencies and acceptance checks before scheduling work.",
    icon: ShieldCheck,
  },
];

const allowedImageHosts = [
  "res.cloudinary.com",
  "images.pexels.com",
  "img.freepik.com",
  "images.unsplash.com",
  "api.kraviona.com",
  "kraviona.com",
  "cdn.jsdelivr.net",
];

export const metadata = buildMetadata({
  image: "/images/studio/collaboration.webp",
  imageAlt: "Kraviona Tech Solutions engineering and technical SEO leadership team",
  title: "Kraviona Team | MERN Stack & Technical SEO Experts",
  description:
    "Meet the Kraviona team building AI-ready software, Next.js platforms, cloud backends, and Generative Engine Optimization for ambitious businesses.",
  path: "/team",
  image: DEFAULT_OG_IMAGE,
  imageAlt: "Kraviona team",
  keywords: [
    "Kraviona team",
    "Kraviona Tech Solutions team",
    "MERN stack and technical SEO experts",
    "AI software engineering India",
    "Next.js development team",
  ],
});

async function getTeamMembers() {
  try {
    const response = await fetch(`${API_URL}/public/team`, {
      next: { revalidate: 3600 },
    });

    if (!response.ok) return fallbackMembers;

    const data = await response.json();
    const members = Array.isArray(data?.data) ? data.data : [];

    return members.length ? members : fallbackMembers;
  } catch {
    return fallbackMembers;
  }
}

function getImageSrc(member) {
  const avatar = member.avatar || "";

  if (!avatar) return "/amar.jpeg";
  if (avatar.startsWith("/")) return avatar;

  try {
    const url = new URL(avatar);
    return allowedImageHosts.includes(url.hostname) ? avatar : "/amar.jpeg";
  } catch {
    return "/amar.jpeg";
  }
}

function getSocialIcon(name = "") {
  const key = name.toLowerCase();
  if (key.includes("linkedin")) return Linkedin;
  if (key.includes("github")) return Github;
  if (key.includes("mail") || key.includes("email")) return Mail;
  return Globe;
}

function teamSchema(members) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": "https://www.kraviona.com/team#team",
    name: "Kraviona Team",
    itemListElement: members.map((member, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Person",
        name: member.name,
        jobTitle: member.designation,
        image: absoluteImageUrl(getImageSrc(member)),
        url: "https://www.kraviona.com/team",
        worksFor: {
          "@id": "https://www.kraviona.com/#org",
        },
        sameAs: (member.socialLinks || [])
          .map((link) => link.url)
          .filter(Boolean),
      },
    })),
  };
}

const TeamPage = async () => {
  const members = (await getTeamMembers())
    .filter((member) => member.name === "Amar Kumar")
    .map((member) => ({
      _id: member._id,
      name: member.name,
      slug: member.slug,
      avatar: member.avatar,
      designation: member.designation || member.role || "Founder & Lead Software Engineer",
      department: member.department || "Engineering & Leadership",
      bio: member.bio,
      skills: Array.isArray(member.skills) ? member.skills : [],
      socialLinks: Array.isArray(member.socialLinks) && member.socialLinks.length
        ? member.socialLinks
        : Object.entries(member.social || {})
            .filter(([, url]) => Boolean(url))
            .map(([name, url]) => ({ name, url })),
    }));
  if (!members.length) members.push(...fallbackMembers);
  const featured = members[0];
  const departments = [
    ...new Set(members.map((m) => m.department).filter(Boolean)),
  ];

  return (
    <div className="min-h-screen bg-white text-dark font-sans">
      <JsonLd
        data={[
          teamSchema(members),
          breadcrumbSchema([
            { name: "Home", url: "https://www.kraviona.com" },
            { name: "Team", url: "https://www.kraviona.com/team" },
          ]),
        ]}
      />

      <section className="border-b border-primary/10 bg-hero-gradient">
        <div className="mx-auto grid max-w-[1340px] gap-12 px-6 py-16 md:grid-cols-[1fr_380px] md:items-center lg:px-8 lg:py-14">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="mb-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-muted"
            >
              <Link href="/" className="hover:text-primary transition-colors">
                Home
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-accent-dark" aria-hidden="true" />
              <span className="text-primary" aria-current="page">
                Team
              </span>
            </nav>

            <span className="block w-fit rounded-full border border-accent-dark/20 bg-accent-tint px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-accent-dark">
              Our Engineering Team
            </span>

            <h1 className="mt-5 max-w-3xl text-4xl font-black leading-[1.1] tracking-tight text-dark sm:text-5xl lg:text-6xl">
              Meet the Kraviona Team
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-brand-muted sm:text-lg">
              Kraviona is a technology studio in East Delhi specializing in MERN stack engineering, Next.js platforms, backend APIs, workflow automation, and technical SEO for teams that value reliable delivery.
            </p>

            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                href="/contact"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent-dark px-6 py-3 text-sm font-bold text-white shadow-brand-sm transition hover:brightness-95"
              >
                Work with the team
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                href="/services"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-primary/20 bg-white px-5 py-3 text-sm font-bold text-primary transition hover:border-primary hover:bg-primary-tint"
              >
                Explore Services
              </Link>
            </div>

            <dl className="mt-10 grid max-w-xl grid-cols-3 gap-4 border-t border-primary/10 pt-6">
              <div>
                <dt className="text-xl font-black text-accent-dark sm:text-2xl">
                  Planning
                </dt>
                <dd className="mt-1 text-xs font-semibold text-brand-muted">
                  Project scope
                </dd>
              </div>
              <div>
                <dt className="text-xl font-black text-primary sm:text-2xl">
                  MERN + AI
                </dt>
                <dd className="mt-1 text-xs font-semibold text-brand-muted">
                  Full-stack delivery
                </dd>
              </div>
              <div>
                <dt className="text-xl font-black text-primary sm:text-2xl">
                  Delhi NCR
                </dt>
                <dd className="mt-1 text-xs font-semibold text-brand-muted">
                  Serving global clients
                </dd>
              </div>
            </dl>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-3xl border border-primary/15 bg-white shadow-card">
              <div className="relative aspect-[4/4.2] bg-primary-tint">
                <Image
                  src={getImageSrc(featured)}
                  alt={`Portrait of ${featured.name} at Kraviona Tech Solutions`}
                  fill
                  sizes="(min-width: 768px) 380px, 100vw"
                  priority
                  className="object-cover"
                />
              </div>
              <div className="p-6">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent-dark">
                  Leadership Spotlight
                </p>
                <h2 className="mt-1.5 text-2xl font-black text-dark">
                  {featured.name}
                </h2>
                <p className="mt-0.5 text-sm font-semibold text-primary">
                  {featured.designation}
                </p>
                {featured.bio && (
                  <p className="mt-3 text-sm leading-relaxed text-brand-muted">
                    {featured.bio.replace(/\*\*([^*]+)\*\*/g, "$1")}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-primary/10 bg-white">
        <div className="mx-auto grid max-w-[1340px] gap-6 px-6 py-14 md:grid-cols-3 lg:px-8">
          {pillars.map(({ title, description, icon: Icon }) => (
            <div
              key={title}
              className="rounded-3xl border border-primary/15 bg-surface p-7 transition-all hover:border-primary/35 hover:bg-white hover:shadow-card"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-tint text-accent-dark">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-5 text-lg font-extrabold text-dark">
                {title}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-brand-muted">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-surface">
        <div className="mx-auto max-w-[1340px] px-6 py-16 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-accent-dark">
                Team Directory
              </p>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-dark sm:text-4xl">
                Engineers, architects &amp; technical SEO specialists.
              </h2>
            </div>
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/15 bg-white px-4 py-2 text-xs font-bold text-primary shadow-xs">
              <Users className="h-4 w-4 text-accent-dark" />
              {departments.join(" · ") || "Engineering"}
            </div>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {members.map((member) => (
              <article
                key={member._id || member.slug || member.name}
                className="flex flex-col justify-between rounded-3xl border border-primary/15 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-primary/35 hover:shadow-card"
              >
                <div>
                  <div className="flex items-start gap-4">
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-primary-tint">
                      <Image
                        src={getImageSrc(member)}
                        alt={`Portrait of ${member.name} at Kraviona Tech Solutions`}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-lg font-black text-dark">
                        {member.name}
                      </h3>
                      <p className="mt-0.5 text-sm font-semibold text-accent-dark">
                        {member.designation}
                      </p>
                      {member.department && (
                        <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-brand-muted">
                          {member.department}
                        </p>
                      )}
                    </div>
                  </div>

                  {member.bio && (
                    <p className="mt-5 line-clamp-4 text-sm leading-relaxed text-brand-muted">
                      {member.bio.replace(/\*\*([^*]+)\*\*/g, "$1")}
                    </p>
                  )}

                  {Array.isArray(member.skills) && member.skills.length > 0 && (
                    <div className="mt-5 flex flex-wrap gap-2">
                      {member.skills.slice(0, 5).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg bg-surface px-2.5 py-1 text-xs font-semibold text-primary border border-primary/10"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {Array.isArray(member.socialLinks) &&
                  member.socialLinks.length > 0 && (
                    <div className="mt-6 flex items-center gap-2 border-t border-primary/10 pt-4">
                      {member.socialLinks
                        .filter((link) => link.url)
                        .slice(0, 4)
                        .map((link) => {
                          const Icon = getSocialIcon(link.name);
                          return (
                            <a
                              key={`${member.name}-${link.url}`}
                              href={link.url}
                              aria-label={`${member.name} on ${link.name || "social"}`}
                              target="_blank"
                              rel="noreferrer"
                              className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/15 text-primary transition-colors hover:border-accent-dark hover:bg-accent-tint hover:text-accent-dark"
                            >
                              <Icon className="h-4 w-4" />
                            </a>
                          );
                        })}
                    </div>
                  )}
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-primary/10 bg-white">
        <div className="mx-auto max-w-[1340px] px-6 py-16 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
            <div className="rounded-3xl border border-primary/15 bg-surface p-8">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent-dark">
                Editorial &amp; Engineering Policy
              </p>
              <h2 className="mt-2 text-2xl font-black text-dark sm:text-3xl">
                How technical articles and system builds are reviewed
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-brand-muted sm:text-base">
                Every architecture guide, tutorial, and software implementation published by Kraviona is written from direct engineering work across Next.js, React, Node.js, MongoDB, cloud deployment, and search indexing diagnostics.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-brand-muted sm:text-base">
                We verify HTTP responses, canonical tags, sitemap outputs, and code behavior against live builds before shipping recommendations—never filling documentation with unverified claims, inflated metrics, or invented case studies.
              </p>
            </div>

            <div className="rounded-3xl border border-primary/15 bg-surface p-8">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent-dark">
                Core Technical Practices
              </p>
              <h2 className="mt-2 text-2xl font-black text-dark sm:text-3xl">
                Direct collaboration from scoping to production launch
              </h2>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-brand-muted sm:text-base">
                <li>
                  <strong className="text-dark">Full-Stack Web Platforms:</strong> Server-rendered Next.js frontends, REST APIs in Express/Node.js, and schema-backed MongoDB data models.
                </li>
                <li>
                  <strong className="text-dark">AI &amp; Workflow Integration:</strong> Deterministic API handoffs, RAG retrieval pipelines, and auditable webhook automations.
                </li>
                <li>
                  <strong className="text-dark">Technical SEO &amp; Speed:</strong> Clean URL canonicalization, structured JSON-LD verification, and sub-second TTFB tuning from East Delhi for global teams.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-primary/10 bg-primary-tint">
        <div className="mx-auto flex max-w-[1340px] flex-col gap-6 px-6 py-16 md:flex-row md:items-center md:justify-between lg:px-8">
          <div className="w-full max-w-64 shrink-0 self-center"><StudioArt name="strategy" /></div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-accent-dark">
              Start Collaborating
            </p>
            <h2 className="mt-2 max-w-2xl text-3xl font-black tracking-tight text-dark sm:text-4xl">
              Need an experienced engineering team for your next launch?
            </h2>
            <p className="mt-2 text-sm text-brand-muted sm:text-base">
              Talk with us about custom software, AI workflow automation, or technical SEO.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/contact"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-accent-dark px-6 py-3 text-sm font-bold text-white shadow-brand-sm transition hover:brightness-95"
            >
              Contact Kraviona
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/careers"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-primary/20 bg-white px-5 py-3 text-sm font-bold text-primary transition hover:border-primary"
            >
              View Open Roles
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default TeamPage;
